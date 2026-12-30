'use strict';

// Vom Namen der Seite zur Zeile: „auf der Versandseite die große Überschrift“ ist infos/versand.html:58.
// Gemma suchte am 30.12.2026 selbst nach „Versand“ und änderte in einem von drei Versuchen die falsche
// Überschrift. Stehen die Überschriften der Seite schon beim Auftrag, gibt es nichts zu raten, und das
// Suchen und Nachlesen fällt weg. Auf dem Laptop spart das eine halbe Minute.

const { glatt } = require('./wissen');

// So heißt eine Seite im Gespräch, wenn die Datei anders heißt.
const ANDERS = { index: 'startseite|homepage|hauptseite', cart: 'warenkorb(-?seite)?|einkaufswagen', wishlist: 'wunschliste|merkzettel', success: 'danke-?seite|bestellbestaetigung', tracking: 'sendungsverfolgung', 404: 'fehlerseite', retouren: 'rueckgabe-?seite' };
// Hier geht es um das, was dasteht, nicht darum, wie es aussieht.
const TEXT = /ueberschrift|titel|headline|abschnitt|absatz|\btext|\bsatz\b|\bsaetze|\bwort\b|\bwoerter|\bsteh(t|en)\b|\bheiss(t|en)\b|\blauten\b|schreib|formulier|\b(be|um)?nenn/;
const DAZU = /\b(dazu|ergaenz|einfueg|einzufueg|fueg|hinzu|unter|darunter|darueber|danach|davor|noch (ein|den|die|das))/;
// In einem Projekt mit nur einer Seite ist sie gemeint, außer es geht um Code.
const KEINE_SEITE = /\b(funktion|methode|klasse|tests?|skript|script|programm|python|node|server|api|befehl|datei|readme)\b/;
const GROSSE = /\b(gross|oberst|erst|haupt)[a-z]* ?(ueberschrift|titel)|seitentitel/;

// Die Seiten, von denen die Rede ist, höchstens zwei. Ohne Zitate fragen: „In den Warenkorb“ ist ein Knopf.
async function seitenZu(text, projekt) {
  await projekt.totes();
  const t = glatt(text), alle = (await projekt.liste()).filter((d) => /\.html?$/i.test(d) && !/^produkte\//.test(d) && projekt.rang(d) <= 3);
  if (alle.length === 1) return KEINE_SEITE.test(t) ? [] : alle;
  const name = (d) => glatt(d.split('/').pop().replace(/\.html?$/i, '')), stamm = (d) => name(d).replace(/[.*+?^${}()|[\]\\]/g, '').replace(/(en|e|n|s)$/, '').replace(/[-_ ]+/g, '[ -]') + '(en|e|n|s)?';
  const mit = (muster) => alle.filter((d) => name(d).length > 2 && new RegExp(`(^|[^a-z0-9])(${muster(d)})(?![a-z0-9])`).test(t));
  const sicher = mit((d) => [`${stamm(d)}s?[ -]?(seite|erklaerung|belehrung)`, ANDERS[name(d)]].filter(Boolean).join('|'));
  return (sicher.length ? sicher : mit(stamm)).slice(0, 2);
}

// → ['58  <h1 class="m-seitentitel">Versand &amp; Lieferzeiten</h1>', …], ohne Kopf und Fuß, die auf jeder Seite gleich sind
function ueberschriften(projekt, datei, { nurGrosse = false, max = 12 } = {}) {
  const t = projekt.leseGanz(datei).text, zu = [...t.matchAll(/<!--[\s\S]*?-->|<(footer|nav|template|script|style|noscript)\b[\s\S]*?<\/\1>/gi)].map((m) => [m.index, m.index + m[0].length]);
  let l = [...t.matchAll(/<h([1-3])\b[^>]*>[\s\S]*?<\/h\1>/gi)].filter((m) => !zu.some(([a, b]) => m.index > a && m.index < b));
  if (nurGrosse && l.some((m) => m[1] === '1')) l = l.filter((m) => m[1] === '1');
  return l.slice(0, max).map((m) => { const z = t.slice(0, m.index).split('\n').length, hoch = m[0].split('\n').length - 1; return `${z}${hoch ? `-${z + hoch}` : ''}  ${m[0].replace(/\s+/g, ' ').slice(0, 200)}`; });
}

// Der Abschnitt unter einer Überschrift, damit Neues dort landet, wo schon Text steht, und nicht eine Überschrift weiter.
function abschnitt(projekt, datei, zeile, zeichen = 1000) {
  const z = projekt.leseGanz(datei).text.split(/\r?\n/); let bis = zeile;
  while (bis < z.length && !/<h[1-3]\b|<\/(section|article|main|body)>/i.test(z[bis])) bis++;
  while (bis > zeile && /^\s*(<\/(div|address|figure)>\s*)?$/i.test(z[bis - 1])) bis--; // dahinter stünde Neues neben dem Textblock statt darin
  const aus = []; let n = 0;
  for (let i = zeile - 1; i < bis; i++) { if (!z[i].trim() || (i && z[i].trim() === z[i - 1].trim())) continue; const x = `${i + 1}  ${z[i].trim().slice(0, 200)}`; if ((n += x.length) > zeichen && aus.length > 1) { aus.push(`(the section goes on to line ${bis})`); break; } aus.push(x); }
  return aus;
}

module.exports = { seitenZu, ueberschriften, abschnitt, TEXT, DAZU, GROSSE };
