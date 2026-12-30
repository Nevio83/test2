'use strict';

// Ein Stück Text in einer Datei durch ein anderes ersetzen, so wie ein Modell
// es vorschlägt. Modelle treffen den alten Text oft nicht aufs Zeichen genau:
// anderer Einzug, Leerzeichen am Zeilenende, „ statt ", Windows-Zeilenenden.
// Das wird hier in fester Reihenfolge ausgeglichen, aber nur, wenn die Stelle
// danach eindeutig ist. Geraten wird nie: sonst bekommt das Modell die
// ähnlichste Stelle gezeigt und versucht es noch einmal.

const { vergleiche } = require('./diff');

function zeilenEnde(text) {
  const crlf = (text.match(/\r\n/g) || []).length;
  const lf = (text.match(/\n/g) || []).length - crlf;
  return crlf > lf ? '\r\n' : '\n';
}
const nurLf = (t) => String(t).replace(/\r\n?/g, '\n');

// Text ohne \r, dazu zu jeder Stelle die Stelle im Original.
function ohneCr(text) {
  if (!text.includes('\r')) return { text, zurueck: (i) => i };
  const karte = []; let aus = '';
  for (let i = 0; i < text.length; i++) {
    karte.push(i); // bei \r\n die Stelle des \r: ein Umbruch bleibt immer ganz
    if (text[i] === '\r') { aus += '\n'; if (text[i + 1] === '\n') i++; } else aus += text[i];
  }
  karte.push(text.length);
  return { text: aus, zurueck: (i) => karte[i] };
}

// Zeichen für Zeichen, die Länge bleibt gleich.
const TYPO = [[/[“”„‟«»]/g, '"'], [/[‘’‚‛]/g, "'"], [/[–—−]/g, '-'], [/[\u00a0\u202f\u2009]/g, ' ']];
function schlicht(t) { return TYPO.reduce((s, [von, nach]) => s.replace(von, nach), t); }

function alleStellen(text, such) {
  const aus = []; let i = text.indexOf(such);
  while (i !== -1) { aus.push([i, i + such.length]); i = text.indexOf(such, i + Math.max(1, such.length)); }
  return aus;
}

// Vergleicht zeilenweise nach einer Regel und gibt Bereiche [von, bis) zurück.
function zeilenweise(text, such, regel) {
  const t = text.split('\n'), s = such.split('\n');
  while (s.length && !s[0].trim()) s.shift();
  while (s.length && !s[s.length - 1].trim()) s.pop();
  if (!s.length) return [];
  const ziel = s.map(regel), hat = t.map(regel);
  const anfang = []; let p = 0;
  for (const z of t) { anfang.push(p); p += z.length + 1; }
  const aus = [];
  for (let i = 0; i + ziel.length <= hat.length; i++) {
    let j = 0;
    while (j < ziel.length && hat[i + j] === ziel[j]) j++;
    if (j === ziel.length) aus.push([anfang[i], anfang[i + j - 1] + t[i + j - 1].length, i]);
  }
  return aus;
}

const einzug = (z) => (z.match(/^[ \t]*/) || [''])[0];

// Der neue Text soll so eingerückt sein wie die Stelle, die er ersetzt.
function einzugAnpassen(neu, altVomModell, altInDatei) {
  const ersteM = altVomModell.split('\n').find((z) => z.trim());
  const ersteD = altInDatei.split('\n').find((z) => z.trim());
  if (!ersteM || !ersteD) return neu;
  const m = einzug(ersteM), d = einzug(ersteD);
  if (m === d) return neu;
  return neu.split('\n').map((z) => {
    if (!z.trim()) return z;
    if (z.startsWith(m)) return d + z.slice(m.length);
    return z;
  }).join('\n');
}

function leerRand(t) { return t.replace(/^(?:[ \t]*\n)+/, '').replace(/(?:\n[ \t]*)+$/, ''); }

function zeileVon(text, stelle) {
  let n = 1;
  for (let i = text.indexOf('\n'); i !== -1 && i < stelle; i = text.indexOf('\n', i + 1)) n++;
  return n;
}

// Ähnlichste Stelle für die Fehlermeldung (nie zum Schreiben).
function aehnlichste(text, such) {
  const t = text.split('\n'), s = such.split('\n').map((z) => z.trim()).filter(Boolean);
  if (!s.length || t.length > 20000) return null;
  const wort = (z) => new Set(schlicht(z).toLowerCase().match(/[\p{L}\p{N}_$]+/gu) || []);
  const ziel = new Set(s.flatMap((z) => [...wort(z)]));
  if (!ziel.size) return null;
  const punkte = t.map((z) => { const w = wort(z); let g = 0; for (const x of w) if (ziel.has(x)) g++; return w.size ? g / Math.sqrt(w.size) : 0; });
  const weite = Math.max(s.length, 1);
  let beste = -1, wert = 0, summe = 0;
  for (let i = 0; i < t.length; i++) {
    summe += punkte[i];
    if (i >= weite) summe -= punkte[i - weite];
    if (i >= weite - 1 && summe > wert + 1e-9) { wert = summe; beste = i - weite + 1; }
  }
  if (beste < 0 || wert < 0.8) return null;
  const von = Math.max(0, beste - 1), bis = Math.min(t.length, beste + Math.min(weite, 24) + 1);
  return { zeile: von + 1, text: t.slice(von, bis).join('\n') };
}

// { ok, inhalt, stellen, art } oder { ok: false, grund, hilfe }
function ersetze(inhalt, alt, neu, { alle = false } = {}) {
  const altLf = nurLf(alt), neuLf = nurLf(neu);
  if (!altLf.trim()) return { ok: false, grund: 'leer', hilfe: 'old_text is empty. Copy the exact text to replace from the file.' };
  if (altLf === neuLf) return { ok: false, grund: 'gleich', hilfe: 'old_text and new_text are identical, nothing would change.' };
  const { text, zurueck } = ohneCr(inhalt);
  const ende = zeilenEnde(inhalt);
  // Dieselbe erste Zeile, nur anders eingerückt, und danach etwas Neues: Der Einzug ist ein Versehen.
  const erste = (t) => (t.split('\n').find((z) => z.trim()) || '').trim(), gestrafft = (t) => t.split('\n').map((z) => z.trim()).join('\n');
  const neuGerade = erste(altLf) === erste(neuLf) && gestrafft(altLf) !== gestrafft(neuLf) ? einzugAnpassen(neuLf, neuLf, altLf) : neuLf;

  const wege = [
    ['genau', () => alleStellen(text, altLf), () => neuGerade],
    ['zeilenende', () => zeilenweise(text, altLf, (z) => z.trimEnd()), () => leerRand(neuLf)],
    ['zeichen', () => alleStellen(schlicht(text), schlicht(altLf)), () => neuGerade],
    ['einzug', () => zeilenweise(text, altLf, (z) => schlicht(z).trim().replace(/[ \t]+/g, ' ').replace(/…/g, '...')),
      (von, bis) => leerRand(einzugAnpassen(leerRand(neuLf), leerRand(altLf), text.slice(von, bis)))]
  ];
  for (const [art, suche, ersatz] of wege) {
    const stellen = suche();
    if (!stellen.length) continue;
    if (stellen.length > 1 && !alle) {
      const wo = stellen.slice(0, 8).map(([v]) => zeileVon(text, v)).join(', ');
      return {
        ok: false, grund: 'mehrfach', stellen: stellen.length,
        hilfe: `old_text occurs ${stellen.length} times (lines ${wo}). Add more surrounding lines so that it is unique, or set replace_all to true if all of them should change.`
      };
    }
    let aus = '', bisher = 0;
    for (const [von, bis] of stellen) {
      if (von < bisher) continue;
      aus += inhalt.slice(zurueck(bisher), zurueck(von)) + ersatz(von, bis).replace(/\n/g, ende);
      bisher = bis;
    }
    aus += inhalt.slice(zurueck(bisher));
    if (aus === inhalt) return { ok: false, grund: 'gleich', hilfe: 'The file already contains the new text, nothing changed.' };
    return { ok: true, inhalt: aus, stellen: stellen.length, art };
  }
  // Vielleicht sind die Zeilennummern mitkopiert, die nur für das Modell davorstehen.
  const ohneNr = (t) => t.replace(/^[ \t]*\d+(: | {2})/gm, '');
  if (ohneNr(altLf) !== altLf) { const r = ersetze(inhalt, ohneNr(altLf), ohneNr(neuLf), { alle }); if (r.ok) return r; }
  if (nurLf(inhalt).includes(neuLf.trim()) && neuLf.trim().length > 12) {
    return { ok: false, grund: 'schon', hilfe: 'old_text was not found, but new_text is already in the file. The change is probably done already.' };
  }
  const nah = aehnlichste(text, altLf);
  return {
    ok: false, grund: 'fehlt',
    hilfe: 'old_text was not found in the file. ' + (nah
      ? `The most similar place starts at line ${nah.zeile}:\n${nah.text}\nCopy the text exactly from there and try again.`
      : 'Read the file again and copy the exact text.')
  };
}

// Neue Zeilen hinter Zeile n: so eingerückt wie die Nachbarn, und ein Listenpunkt gehört in die Liste. Gemma fügte
// am 30.12.2026 <li> hinter </ul> ein, der Punkt stand dann außerhalb und sah anders aus. → { n, neu }
const DRIN = { li: 'ul|ol|menu', tr: 'tbody|thead|tfoot|table', td: 'tr', th: 'tr', option: 'select|optgroup', dt: 'dl', dd: 'dl' };
function passeEin(z, n, neu, datei) {
  if (!/\.(html?|css|[cm]?js|jsx|tsx?|json|vue|svelte)$/i.test(datei)) return { n, neu };
  const m = /^\s*<(li|tr|td|th|option|dt|dd)\b/i.exec(neu[0]);
  if (m && n > 0 && new RegExp(`^\\s*</(${DRIN[m[1].toLowerCase()]})>\\s*$`, 'i').test(z[n - 1])) n--;
  const davor = z.slice(0, n).reverse().find((x) => x.trim()) || '', danach = z.slice(n).find((x) => x.trim()) || '';
  // Öffnet die Zeile davor etwas, gilt der Rand der Zeile danach.
  const auf = /[{[(]\s*$/.test(davor) || (/<[a-z](?:[^<>]*[^/<>])?>\s*$/i.test(davor) && !/<(br|hr|img|input|meta|link|wbr|source)\b[^<>]*>\s*$/i.test(davor));
  const rand = auf && einzug(danach).length > einzug(davor).length ? einzug(danach) : einzug(davor);
  return { n, neu: rand && neu.some((x) => /^\S/.test(x)) ? neu.map((x) => (x.trim() ? rand + x : x)) : neu };
}

// insert_lines braucht die Zeilennummer, und zählen können Modelle nicht: Gemma schob am 30.12.2026 neuen Code mitten in eine
// fremde Funktion. Jede Zeile zu nummerieren kostet halb so viel Lesezeit wie der Text selbst, darum nur, wo etwas aufhört, und
// jede fünfte: das ist ein Sechstel.
const nummeriert = (zeilen, ab = 1) => zeilen.map((z, i) => (z.trim() && (!i || i === zeilen.length - 1 || !zeilen[i + 1].trim() || !((i + ab) % 5)) ? `${i + ab}: ${z}` : z)).join('\n');

// Was für Zeilen sind das: 'html', 'js', 'css' oder '' für gewöhnlichen Text?
const JS = /=>|\$\{|\b(const|let|var|function|return|document|window|await)\b|\b(if|for|while|switch|catch)\s*\(|\.\w+\(|\w\(\)\s*;?\s*$/;
function art(l) {
  const z = l.filter((x) => x.trim()); if (!z.length || /^\s*</.test(z[0])) return z.length ? 'html' : '';
  if (z.some((x) => JS.test(x))) return z.some((x) => /[;{}]\s*$|=>/.test(x)) ? 'js' : '';
  return z.some((x) => x.includes('{')) && z.every((x) => /^\s*([^{};]+\{([^{}]*\})?|[\w-]+\s*:[^;{}]+;?|\}|\/\*.*\*\/)\s*$/.test(x)) ? 'css' : '';
}
// Worin steht die Stelle nach Zeile n: 'script', 'style' oder '' für die Seite selbst?
function teil(z, n) { let t = ''; for (const x of z.slice(0, n)) for (const m of x.matchAll(/<(\/?)(script|style)\b/gi)) { const w = m[2].toLowerCase(); if (!t && !m[1]) t = w; else if (m[1] && w === t) t = ''; } return t; }

// Code gehört ins Skript und CSS in den Stil: Gemma schrieb am 30.12.2026 den Code zum neuen Knopf direkt unter den Knopf, die Seite
// zeigte ihn dann als Text. → { n, verlegt } oder { fehlt: 'script' }, wenn die Seite keins hat
const TEIL = { js: 'script', css: 'style' };
function amPlatz(z, n, neu) {
  const soll = TEIL[art(neu)]; if (!soll || teil(z, n) === soll) return { n };
  if (n > 0 && new RegExp(`^\\s*</${soll}>\\s*$`, 'i').test(z[n - 1])) return { n: n - 1 }; // eine Zeile zu weit
  let ab = -1, ort = null;
  z.forEach((x, i) => {
    if (ab < 0 && new RegExp(`<${soll}\\b(?![^>]*\\b(src=|type=["']?(?!module|text/)))[^>]*>\\s*$`, 'i').test(x)) ab = i + 1;
    else if (ab >= 0 && new RegExp(`</${soll}>`, 'i').test(x)) { if (!ort || i - ab > ort.bis - ort.ab) ort = { ab, bis: i }; ab = -1; }
  });
  if (!ort) return { n, fehlt: soll };
  while (ort.bis > ort.ab && !z[ort.bis - 1].trim()) ort.bis--;
  // Steckt das ganze Skript in einer Hülle, (() => { … })(), dann hinein: Draußen kennt der Code die Daten der Seite nicht.
  const innen = z.slice(ort.ab, ort.bis).filter((x) => x.trim()), zu = innen[innen.length - 1] || '';
  if (soll === 'script' && innen.length > 2 && /^\s*\}\)?(\(\))?\)?;?\s*$/.test(zu) && /\{\s*$/.test(innen[0]) && innen.slice(1, -1).every((x) => einzug(x).length > einzug(zu).length)) ort.bis--;
  return { n: ort.bis, verlegt: soll };
}

// Zeilennummern altern: Kommt oben eine Zeile dazu, stimmt darunter keine mehr, die das Modell vorher gelesen hat.
// → die Zeile in neu, die in alt die Nummer n hatte
function versetzt(alt, neu, n) {
  if (alt === neu || n < 1) return n;
  let a = 0, b = 0;
  for (const [art] of vergleiche(alt, neu)) { if (art !== '+') a++; if (art !== '-') b++; if (art !== '+' && a === n) return b; }
  return b;
}
// Von mehreren möglichen Stellen die, an die der neue Block passt: Code ins Skript, Knöpfe in die Seite, und dem Einzug nach.
// Bei Gleichstand die erste.
function besteStelle(z, moeglich, neu) {
  const was = z.some((x) => /<\/(script|style)>/i.test(x)) ? art(neu) : '', falsch = (n) => (was && teil(z, n) !== (TEIL[was] || '') ? 5 : 0);
  const ein = einzug(neu.find((x) => x.trim()) || '').length, leer = (x) => x == null || !x.trim(), zu = (x) => !leer(x) && /^\s*([}\])]|<\/)/.test(x);
  const punkte = (n) => {
    const davor = z[n - 1], danach = z[n]; let p = leer(davor) || leer(danach) ? 1 : 0; if (!ein || leer(davor)) return p;
    const d = einzug(davor).length; if (d === ein || (d < ein && /[{[(>]\s*$/.test(davor))) p += 2; else if (d > ein) p -= 2;
    return p - (zu(danach) && einzug(danach).length >= ein && d >= ein ? 2 : 0); // hinter die Klammer, nicht davor
  };
  return [...new Set(moeglich)].map((n) => [punkte(n) - falsch(n), n]).reduce((x, y) => (y[0] > x[0] ? y : x))[1];
}

module.exports = { ersetze, passeEin, amPlatz, art, nummeriert, versetzt, besteStelle, zeilenEnde, nurLf };
