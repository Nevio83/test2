// Liest aus dem Wunschfeld, was sich ohne Texthelfer einstellen lässt: „Ruhiger, in Blau und mit Klavier, ohne Stimme“.
// Was dann noch übrig ist, betrifft die Texte und geht an den Texthelfer (kern/texthelfer.js).

const { WUNSCH } = require('./farben.js');
const { farbenVon } = require('./hilfen.js');

const NICHT = '(?:nicht|kein|keine|keinen|keiner|ohne)\\s+(?:in\\s+|so\\s+|zu\\s+)?';
const FARBE = {
  rot: 'rot|tomatenrot|weinrot', orange: 'orange', gelb: 'gelb|gold|golden', gruen: 'grün|gruen|waldgrün|dunkelgrün|hellgrün', tuerkis: 'türkis|tuerkis|petrol|mint', blau: 'blau|dunkelblau|hellblau|himmelblau',
  violett: 'violett|lila', rosa: 'rosa|pink|rosé'
};
const TEMPO = { ruhig: 'ruhig|langsam|gemütlich|entspannt|gelassen|gemächlich', flott: 'flott|schnell|rasant|dynamisch|zackig|knackig|energisch|energiegeladen|mehr tempo' };
const STUECK = {
  ohne: '(?:ohne|keine)\\s+(?:\\S+\\s+)?musik', lofi: 'lo-?fi', house: 'house|techno|club-?musik|elektronisch\\S*\\s+musik', stummfilm: 'klavier|ragtime|stummfilmmusik', konsole: 'videospiel-?musik|8-?bit|chiptune', mittelalter: 'mittelalter\\S*|flöte|laute\\s+und',
  edel: 'harfe|klassisch\\S*\\s+musik|festlich\\S*\\s+musik|edle\\s+musik', nacht: 'synthesizer|synthwave|achtziger\\S*|80er\\S*', druck: 'bläser|kräftige\\s+musik|bass', neugier: 'streicher|gezupft\\S*|neugierige\\s+musik',
  pop: 'ukulele|(?:fröhliche|lustige)\\s+musik|gute[- ]laune[- ]musik|pop-?musik', ruhig: 'gitarre|kalimba|ruhige\\s+musik|sanfte\\s+musik'
};
const STIMME = {
  '': '(?:ohne|keine)\\s+(?:stimme|sprecher(?:in)?|erzähler(?:in)?)|nicht\\s+(?:sprechen|vorlesen)', 'mann-tief': 'tiefe[rnms]?\\s+(?:männer)?stimme', 'frau-ruhig': 'ruhige[rnms]?\\s+(?:(?:frauen)?stimme|frau)', 'mann-sanft': 'sanfte[rnms]?\\s+(?:männer)?stimme',
  'mann-locker': 'lockere[rnms]?\\s+(?:männer)?stimme', 'frau-frisch': 'junge[rnms]?\\s+(?:(?:frauen)?stimme|frau)', mann: 'männerstimme|männliche[rnms]?\\s+stimme|sprecher|erzähler', frau: 'frauenstimme|weibliche[rnms]?\\s+stimme|sprecherin|erzählerin|mit\\s+stimme'
};
const NAME = { ruhig: 'ruhiger', flott: 'flotter' }, wort = (muster, mehr = '') => new RegExp(`(?<![a-zäöüß])(?:${muster})${mehr}(?![a-zäöüß])`, 'i');
const BEUGUNG = '(?:e|er|es|en|em|ere|erer|eres|eren)?';

/**
 * verstehe(text, produkte) → { wunsch: { farbe, tempo, musik, geraeusche, produktfarbe, texte }, stimme, gesagt: ['Farbe Blau', …], rest }
 * stimme fehlt, wenn nichts dazu dasteht; '' heißt ohne. gesagt zeigt die App als Antwort. rest ist, was nach allem Verstandenen übrig bleibt.
 */
function verstehe(text, produkte = [], musik = []) {
  const wunsch = {}, gesagt = [], erg = { wunsch, gesagt };
  let rest = ` ${String(text || '').replace(/\s+/g, ' ')} `;
  /** Sucht ein Muster, nimmt es aus dem Text und liefert den Treffer. */
  const nimm = (muster) => { const m = muster.exec(rest); if (m) rest = `${rest.slice(0, m.index)} ${rest.slice(m.index + m[0].length)}`; return m; };

  // Text in Anführungszeichen ist der Einstieg, wortwörtlich
  const zitat = nimm(/(?:(?:mit|als|der|den)\s+)?(?:(?:einstieg|hook|überschrift|anfang|titel)\s*:?\s*)?[„“"»‚](.{2,120}?)[“”"«‘](?![a-zäöüß])/i);
  if (zitat) { wunsch.texte = { haken: zitat[1].trim() }; gesagt.push(`Einstieg „${zitat[1].trim()}“`); }

  for (const [wert, muster] of Object.entries(STIMME)) if (nimm(wort(`(?:mit\\s+(?:einer\\s+|einem\\s+)?)?(?:${muster})`))) { erg.stimme = wert; gesagt.push(wert ? 'mit Stimme' : 'ohne Stimme'); break; }
  if (nimm(wort('(?:ohne|keine)\\s+(?:geräusche|klänge|soundeffekte|effekte|töne)'))) { wunsch.geraeusche = false; gesagt.push('ohne Geräusche'); }
  for (const [wert, muster] of Object.entries(STUECK)) if (nimm(wort(`(?:mit\\s+(?:einer\\s+|einem\\s+)?)?(?:${muster})`, '(?:[ -]?musik)?'))) { wunsch.musik = wert; gesagt.push(wert === 'ohne' ? 'ohne Musik' : `Musik „${(musik.find((s) => s.id === wert) || { name: wert }).name}“`); break; }

  // „rosa Wasserkocher“ meint das Produkt, „in Rosa“ das ganze Video
  for (const p of produkte) for (const f of farbenVon(p)) {
    const grund = f.name.toLowerCase().split(/[\s,/-]+/)[0], dinge = p.name.toLowerCase().match(/[a-zäöüß]{4,}/g).join('|');
    if ((wunsch.produktfarbe || {})[p.id] === undefined && nimm(wort(`(?:den|die|das|der|dem|ein|eine|einen)?\\s*${grund}${BEUGUNG}\\s+(?:${dinge}|produkt|modell)|(?:${dinge}|produkt|modell)\\s+in\\s+${grund}`))) {
      wunsch.produktfarbe = { ...wunsch.produktfarbe, [p.id]: f.nr };
      gesagt.push(`Produkt in ${f.name}`);
    }
  }
  if (nimm(wort('(?:in\\s+den\\s+)?(?:original(?:en|e)?\\s*farben|farben\\s+wie\\s+im\\s+menü|wie\\s+im\\s+menü)'))) { wunsch.farbe = 'original'; gesagt.push('Farben wie im Menü'); }
  for (const [wert, muster] of Object.entries(FARBE)) {
    if (wunsch.farbe || nimm(wort(`${NICHT}(?:${muster})`, BEUGUNG))) continue;
    if (nimm(wort(`(?:alles\\s+|mehr\\s+|ganz\\s+)?(?:in\\s+)?(?:${muster})`, `${BEUGUNG}(?:\\s+(?:farben|töne|farbtöne|look))?`))) { wunsch.farbe = wert; gesagt.push(`Farbe ${WUNSCH[wert].name}`); }
  }
  for (const [wert, muster] of Object.entries(TEMPO)) {
    if (nimm(wort(`${NICHT}(?:${muster})`, BEUGUNG))) { wunsch.tempo ??= wert === 'ruhig' ? 'flott' : 'ruhig'; continue; }
    if (nimm(wort(`(?:etwas\\s+|viel\\s+|sehr\\s+|ganz\\s+|mach\\s+es\\s+)?(?:${muster})`, BEUGUNG))) wunsch.tempo ??= wert;
  }
  if (wunsch.tempo) gesagt.push(NAME[wunsch.tempo]);

  // Füllwörter allein sind kein Wunsch an die Texte
  rest = rest.replace(/\s+/g, ' ').replace(/^[\s,.;:!?-]+|[\s,;:-]+$/g, '').replace(/(?:\s*,\s*)+/g, ', ').replace(/^(?:(?:und|aber|bitte|dann|mit)\s+)+|,?\s+bitte$/gi, '');
  const inhalt = rest.toLowerCase().match(/[a-zäöüß0-9]+/g) || [], leer = new Set('bitte und oder mit ohne in im das es soll sollen sein ist ein eine einen alles video film clip mach mache machen mal noch so dazu dann aber etwas mehr farbe farben musik ton tempo stimme gern gerne wäre schön hätte ich will möchte der die den dem als wie auch nur ganz sehr'.split(' '));
  erg.rest = inhalt.some((w) => !leer.has(w)) ? rest : '';
  return erg;
}

module.exports = { verstehe };
