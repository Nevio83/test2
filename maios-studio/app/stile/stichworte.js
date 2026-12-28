// Liest aus dem Wunschfeld, was sich ohne Texthelfer einstellen lässt: „Ruhiger, in Blau und mit Klavier, ohne Stimme“.
// Was dann noch übrig ist, betrifft die Texte und geht an den Texthelfer (kern/texthelfer.js).

const { WUNSCH } = require('./farben.js');
const { farbenVon } = require('./hilfen.js');

const NICHT = '(?:(?:nicht|kein|keine|keinen|keiner|ohne|weniger)\\s+(?:in\\s+|so\\s+|zu\\s+)?|(?:viel\\s+)?zu\\s+)';
const FARBE = {
  rot: 'rot|tomatenrot|weinrot', orange: 'orange', gelb: 'gelb|gold|golden', gruen: 'grün|gruen|waldgrün|dunkelgrün|hellgrün', tuerkis: 'türkis|tuerkis|petrol|mint', blau: 'blau|dunkelblau|hellblau|himmelblau',
  violett: 'violett|lila', rosa: 'rosa|pink|rosé'
};
const TEMPO = { ruhig: 'ruhig|langsam|gemütlich|entspannt|gelassen|gemächlich', flott: 'flott|schnell|rasant|dynamisch|zackig|knackig|energisch|energiegeladen' };
const STUECK = {
  ohne: '(?:ohne|keine)\\s+(?:\\S+\\s+)?musik', lofi: 'lo-?fi', house: 'house|techno|club-?musik|elektronisch\\S*\\s+musik', stummfilm: 'klavier|ragtime|stummfilmmusik', konsole: 'videospiel-?musik|8-?bit|chiptune', mittelalter: 'mittelalter\\S*|flöte|laute\\s+und',
  edel: 'harfe|klassisch\\S*\\s+musik|festlich\\S*\\s+musik|edle\\s+musik', nacht: 'synthesizer|synthwave|achtziger\\S*|80er\\S*', druck: 'bläser|kräftige\\s+musik|bass', neugier: 'streicher|gezupft\\S*|neugierige\\s+musik',
  pop: 'ukulele|(?:fröhliche|lustige)\\s+musik|gute[- ]laune[- ]musik|pop-?musik', ruhig: 'gitarre|kalimba|ruhige\\s+musik|sanfte\\s+musik'
};
const STIMME = {
  '': '(?:ohne|keine)\\s+(?:stimme|sprecher(?:in)?|erzähler(?:in)?)|nicht\\s+(?:sprechen|vorlesen)', 'mann-tief': 'tiefe[rnms]?\\s+(?:männer)?stimme', 'frau-ruhig': 'ruhige[rnms]?\\s+(?:(?:frauen)?stimme|frau)', 'mann-sanft': 'sanfte[rnms]?\\s+(?:männer)?stimme',
  'mann-locker': 'lockere[rnms]?\\s+(?:männer)?stimme', 'frau-frisch': 'junge[rnms]?\\s+(?:(?:frauen)?stimme|frau)', mann: 'männerstimme|männliche[rnms]?\\s+stimme|sprecher|erzähler|von\\s+einem\\s+mann(?:\\s+gesprochen)?', frau: 'frauenstimme|weibliche[rnms]?\\s+stimme|sprecherin|erzählerin|von\\s+einer\\s+frau(?:\\s+gesprochen)?|mit\\s+stimme'
};
const NAME = { ruhig: 'ruhiger', flott: 'flotter' }, wort = (muster, mehr = '') => new RegExp(`(?<![a-zäöüß])(?:${muster})${mehr}(?![a-zäöüß])`, 'i');
const BEUGUNG = '(e|er|es|en|em|ere|erer|eres|eren)?', MIT = '(?:mit\\s+(?:einer\\s+|einem\\s+|etwas\\s+)?)?', VIDEO = '(?=(\\s+(?:video|film|clip))?)';
/** Zwischen diesen Zeichen und Wörtern steht jeweils ein Wunsch für sich. */
const TRENNER = /(\s*[,.;!?\n]+\s*|\s+(?:und|aber|sowie)\s+)/i;
/** Wörter, die allein nichts über den Inhalt sagen. */
const LEER = new Set(('bitte und oder mit ohne in im das es soll sollen sollte sein ist ein eine einen alles video film clip mach mache machen mal noch so dazu dann aber etwas mehr farbe farben musik ton tempo stimme gern gerne wäre schön hätte ich will '
  + 'möchte der die den dem als wie auch nur ganz sehr viel bisschen bloß lieber eher einfach kannst könntest du mir hintergrund look stil stimmung').split(' '));
const leer = (t) => (t.toLowerCase().match(/[a-zäöüß0-9]+/g) || []).every((w) => LEER.has(w));

/**
 * Liest ein Satzstück. Sagt es sonst nichts („etwas ruhiger“, „Klavier“), zählt jedes Stichwort. Mitten in einem Satz über den Inhalt (streng)
 * zählt nur, was eindeutig das Video meint: „in Blau“ und „mit Klavier“ ja, „mein blaues Auto“ und „Papa am Klavier“ nein.
 */
function lies(stueck, produkte, streng) {
  let rest = ` ${stueck} `;
  const funde = [], hat = (art) => funde.some((f) => f[0] === art);
  /** Sucht ein Muster und nimmt es aus dem Text, wenn gilt(Treffer) nichts dagegen hat. */
  const nimm = (muster, gilt) => { const m = muster.exec(rest); if (!m || (streng && gilt && !gilt(m))) return null; rest = `${rest.slice(0, m.index)} ${rest.slice(m.index + m[0].length)}`; return m; };

  for (const [wert, muster] of Object.entries(STIMME)) if (nimm(wort(`${MIT}(?:${muster})`), ([t]) => /^mit\s|stimme|^ohne|^kein|^nicht|gesprochen/i.test(t))) { funde.push(['stimme', wert]); break; }
  if (nimm(wort('(?:ohne|keine)\\s+(?:geräusche|klänge|soundeffekte|effekte|töne)'))) funde.push(['geraeusche', false]);
  for (const [wert, muster] of Object.entries(STUECK)) if (nimm(wort(`${MIT}(?:${muster})`, '(?:[ -]?musik)?'), ([t]) => /^mit\s|musik/i.test(t))) { funde.push(['musik', wert]); break; }

  // „rosa Wasserkocher“ meint das Produkt, „in Rosa“ das ganze Video
  for (const p of produkte) for (const f of farbenVon(p)) {
    const grund = f.name.toLowerCase().split(/[\s,/-]+/)[0], dinge = p.name.toLowerCase().match(/[a-zäöüß]{4,}/g).join('|');
    const muster = wort(`(?:den|die|das|der|dem|ein|eine|einen)?\\s*${grund}${BEUGUNG}\\s+(?:${dinge}|produkt|modell)|(?:${dinge}|produkt|modell)\\s+in\\s+${grund}`);
    if (!funde.some((x) => x[0] === 'produktfarbe' && x[1][0] === p.id) && (streng ? muster.test(rest) : nimm(muster))) funde.push(['produktfarbe', [p.id, f.nr, f.name]]);
  }
  if (nimm(wort('(?:in\\s+den\\s+)?(?:original(?:en|e)?\\s*farben|farben\\s+wie\\s+im\\s+menü|wie\\s+im\\s+menü)'))) funde.push(['farbe', 'original']);
  if (!streng) for (const muster of Object.values(FARBE)) nimm(wort(`${NICHT}(?:${muster})`, BEUGUNG));
  // Bei mehreren Farben gilt die zuerst genannte
  const farben = Object.entries(FARBE).map(([wert, m]) => [wert, wort(`(?:alles\\s+|mehr\\s+|ganz\\s+)?(?:${MIT}|(in\\s+))(?:${m})`, `${BEUGUNG}(\\s+(?:farben|tönen?|farbtönen?|look|hintergrund))?${VIDEO}`)]).map(([wert, m]) => [wert, m, m.exec(rest)]).filter(([, , t]) => t).sort((a, b) => a[2].index - b[2].index);
  for (const [wert, muster] of farben) if (nimm(muster, ([, inn, endung, ding, video]) => (inn && !endung) || ding || video) && !hat('farbe')) funde.push(['farbe', wert]);

  if (nimm(wort('(?:mit\\s+)?(?:mehr|höheres|höherem)\\s+tempo'))) funde.push(['tempo', 'flott']);
  if (nimm(wort('(?:mit\\s+)?(?:weniger|niedrigerem)\\s+tempo'))) funde.push(['tempo', 'ruhig']);
  for (const [wert, muster] of Object.entries(TEMPO)) {
    if (!streng && nimm(wort(`${NICHT}(?:${muster})`, BEUGUNG))) funde.push(['tempo', wert === 'ruhig' ? 'flott' : 'ruhig']);
    else if (nimm(wort(`${MIT}(?:etwas\\s+|viel\\s+|sehr\\s+|ganz\\s+)?(?:${muster})`, `${BEUGUNG}(\\s+(?:tempo|stimmung))?${VIDEO}`), ([, , ding, video]) => ding || video)) funde.push(['tempo', wert]);
  }
  return { funde, rest: rest.replace(/\s+/g, ' ').trim() };
}

/**
 * verstehe(text, produkte) → { wunsch: { farbe, tempo, musik, geraeusche, produktfarbe, texte }, stimme, gesagt: ['Farbe Blau', …], rest }
 * stimme fehlt, wenn nichts dazu dasteht; '' heißt ohne. gesagt zeigt die App als Antwort. rest ist, was nach allem Verstandenen übrig bleibt.
 */
function verstehe(text, produkte = [], musik = []) {
  const wunsch = {}, gesagt = [], erg = { wunsch, gesagt };
  let ganz = String(text || '').replace(/[ \t]+/g, ' ').trim();

  // Text in Anführungszeichen ist der Einstieg, wortwörtlich
  const zitat = /(?:(?:mit|als|der|den)\s+)?(?:(?:einstieg|hook|überschrift|anfang|titel)\s*:?\s*)?[„“"»‚](.{2,120}?)[“”"«‘](?![a-zäöüß])/i.exec(ganz);
  if (zitat) { wunsch.texte = { haken: zitat[1].trim() }; gesagt.push(`Einstieg „${zitat[1].trim()}“`); ganz = `${ganz.slice(0, zitat.index)} , ${ganz.slice(zitat.index + zitat[0].length)}`; }

  const uebernimm = {
    stimme: (w) => { if (erg.stimme === undefined) { erg.stimme = w; gesagt.push(w ? 'mit Stimme' : 'ohne Stimme'); } },
    geraeusche: () => { if (wunsch.geraeusche === undefined) { wunsch.geraeusche = false; gesagt.push('ohne Geräusche'); } },
    musik: (w) => { if (!wunsch.musik) { wunsch.musik = w; gesagt.push(w === 'ohne' ? 'ohne Musik' : `Musik „${(musik.find((s) => s.id === w) || { name: w }).name}“`); } },
    produktfarbe: ([id, nr, name]) => { if ((wunsch.produktfarbe || {})[id] === undefined) { wunsch.produktfarbe = { ...wunsch.produktfarbe, [id]: nr }; gesagt.push(`Produkt in ${name}`); } },
    farbe: (w) => { if (!wunsch.farbe) { wunsch.farbe = w; gesagt.push(w === 'original' ? 'Farben wie im Menü' : `Farbe ${WUNSCH[w].name}`); } },
    tempo: (w) => { if (!wunsch.tempo) { wunsch.tempo = w; gesagt.push(NAME[w]); } }
  };
  const stuecke = ganz.split(TRENNER);
  let rest = '';
  for (let n = 0; n < stuecke.length; n += 2) {
    const locker = lies(stuecke[n], produkte, false), s = leer(locker.rest) ? locker : lies(stuecke[n], produkte, true);
    for (const [art, wert] of s.funde) uebernimm[art](wert);
    if (s.rest && !(s.funde.length && leer(s.rest))) rest += (rest && stuecke[n - 1]) + s.rest;
  }
  // Füllwörter allein sind kein Wunsch an die Texte
  erg.rest = leer(rest) ? '' : rest.replace(/^(?:(?:und|aber|bitte|dann|mit)\s+)+|(?:,?\s+(?:bitte|mit|und))+$/gi, '').trim();
  return erg;
}

module.exports = { verstehe };
