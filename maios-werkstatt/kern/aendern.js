'use strict';

// Ein Stück Text in einer Datei durch ein anderes ersetzen, so wie ein Modell
// es vorschlägt. Modelle treffen den alten Text oft nicht aufs Zeichen genau:
// anderer Einzug, Leerzeichen am Zeilenende, „ statt ", Windows-Zeilenenden.
// Das wird hier in fester Reihenfolge ausgeglichen, aber nur, wenn die Stelle
// danach eindeutig ist. Geraten wird nie: sonst bekommt das Modell die
// ähnlichste Stelle gezeigt und versucht es noch einmal.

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

  const wege = [
    ['genau', () => alleStellen(text, altLf), () => neuLf],
    ['zeilenende', () => zeilenweise(text, altLf, (z) => z.trimEnd()), () => leerRand(neuLf)],
    ['zeichen', () => alleStellen(schlicht(text), schlicht(altLf)), () => neuLf],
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

module.exports = { ersetze, zeilenEnde, nurLf };
