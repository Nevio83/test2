// Gerüst der neuen Stile: Sätze sprechen, Szenen auf den Schlag legen, gemeinsame Angaben für den Maler.
// Die Maler liegen in leinwand/maler/<stil>.js, was ein Stil erzählt, steht in den Dateien neben dieser.

const { spur, schlagVon, aufSchlag, ende, freisteller, flach, PROFIL } = require('../hilfen.js');
const { farbton } = require('../farben.js');
const { geschichten, eigene, BILD } = require('./geschichten.js');

const ARTIKEL = { der: 'Der', die: 'Die', das: 'Das' };

/** Wie lange die Szenen ohne Stimme mindestens stehen, je nach gewünschtem Tempo. */
const TEMPO = { ruhig: 1.25, normal: 1, flott: .88 };

/** Szenen aneinanderreihen: [[name, satz|null, mindestens, luft]…]. Jede dauert so lange wie ihr Satz und beginnt auf einem Schlag. */
async function takte(x, stueck, szenen) {
  const B = schlagVon(stueck), z = {}, paare = [], mal = TEMPO[x.wunsch.tempo] || 1;
  let ab = 0;
  for (const [name, satz, mind = 2, luft = .3] of szenen) {
    const s = satz ? await x.sage(flach(satz)) : null;
    z[name] = Number(ab.toFixed(4));
    paare.push([ab + .12, s]);
    ab += aufSchlag(Math.max(mind * mal, s ? s.dauer + luft : 0), B);
  }
  return { B, z, dauer: Number(ab.toFixed(4)), sprache: spur(...paare) };
}

/**
 * Fertiger Plan für einen Leinwand-Stil. stueck sind die Musikstücke, die zum Stil passen, eins davon wird gezogen.
 * cfg sind die Angaben, die nur dieser Stil braucht; fakten sagt, wie viele Angaben zum Produkt der Maler zeigt.
 */
async function film(x, stil, { stueck = ['pop'], szenen, cfg = {}, fakten = 3, ...mehr }) {
  const lied = x.stueck(...[].concat(stueck)), { B, z, dauer, sprache } = await takte(x, lied, szenen), { p, i } = x, ton = farbton(stil, x);
  return {
    vorlage: '/studio/leinwand.html', musik: { stueck: lied }, sprache,
    cfg: {
      stil, dauer, schlag: B, saat: x.saat, z, ...(ton && { ton }),
      ...(p && { id: p.id, wort: i.wort, der: ARTIKEL[i.der], foto: freisteller(p.id), hook: cfg.hook || x.hook, fakten: i.fakten.slice(0, fakten), zahlen: i.zahlen, teile: i.teile, schritte: i.schritte, ende: ende(p) }),
      ...cfg
    },
    ...mehr
  };
}

/**
 * Die Geschichte dieses Videos: { hook, lage, da, szene, eigen }; szene nennt die Kulisse, die dazugehört, eigen heißt, sie ist nur für dieses Produkt geschrieben.
 * lage und da kommen erst ins Drehbuch, wenn der Stil sie liest: Nicht jeder zeigt beide.
 * Gezogen wird aus den Geschichten des Stils; zwei Karten im Stapel erzählen stattdessen die des Produkts, bei jedem Video eine andere (außer das Bild gehört fest zur Geschichte). Ohne eigene Geschichten im Stil ist es immer die des Produkts.
 */
function geschichte(x, stil) {
  const l = geschichten(stil, x.i.fest, x.p.id), g = x.wahl('geschichte', BILD.has(stil) ? l : [...l, null, null]);
  const [haken, lage, da, szene] = g || [null, x.i.geschichte[1], x.i.geschichte[3]];
  return {
    hook: haken ? x.text('haken', haken) : x.hook, szene, eigen: !!g && eigene(stil, x.p.id).some((e) => e[0] === haken),
    get lage() { return lage && x.text('lage', lage); }, get da() { return da && x.text('da', da); }
  };
}

/** Die übliche Erzählung: Haken, Problem, zwei Sätze zum Produkt, Link. g ist die Geschichte; ohne lage fällt das Problem weg. */
const erzaehlung = (x, g, { haken = 2.2, lage = 0, eins = 3, zwei = 3, ende: schluss = 3.6 } = {}) => [
  ['haken', g.hook, haken], ...(lage ? [['lage', g.lage, lage]] : []), ['eins', x.i.sagt[0], eins], ['zwei', x.i.sagt[1], zwei], ['ende', PROFIL, schluss]
];

module.exports = { ARTIKEL, TEMPO, takte, film, geschichte, erzaehlung };
