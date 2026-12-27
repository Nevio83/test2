// Gerüst der neuen Stile: Sätze sprechen, Szenen auf den Schlag legen, gemeinsame Angaben für den Maler.
// Die Maler liegen in leinwand/maler/<stil>.js, was ein Stil erzählt, steht in den Dateien neben dieser.

const { spur, schlagVon, aufSchlag, ende, freisteller, flach, PROFIL } = require('../hilfen.js');

const ARTIKEL = { der: 'Der', die: 'Die', das: 'Das' };

/** Szenen aneinanderreihen: [[name, satz|null, mindestens, luft]…]. Jede dauert so lange wie ihr Satz und beginnt auf einem Schlag. */
async function takte(x, stueck, szenen) {
  const B = schlagVon(stueck), z = {}, paare = [];
  let ab = 0;
  for (const [name, satz, mind = 2, luft = .3] of szenen) {
    const s = satz ? await x.sage(flach(satz)) : null;
    z[name] = Number(ab.toFixed(4));
    paare.push([ab + .12, s]);
    ab += aufSchlag(Math.max(mind, s ? s.dauer + luft : 0), B);
  }
  return { B, z, dauer: Number(ab.toFixed(4)), sprache: spur(...paare) };
}

/** Fertiger Plan für einen Leinwand-Stil. cfg sind die Angaben, die nur dieser Stil braucht. */
async function film(x, stil, { stueck = 'pop', szenen, cfg = {}, ...mehr }) {
  const { B, z, dauer, sprache } = await takte(x, stueck, szenen), { p, i } = x;
  return {
    vorlage: '/studio/leinwand.html', musik: { stueck }, sprache,
    cfg: {
      stil, dauer, schlag: B, saat: x.saat, z,
      ...(p && { id: p.id, wort: i.wort, der: ARTIKEL[i.der], foto: freisteller(p.id), hook: x.hook, akte: i.akte, fakten: i.fakten, zahlen: i.zahlen, teile: i.teile, schritte: i.schritte, ende: ende(p) }),
      ...cfg
    },
    ...mehr
  };
}

/** Die übliche Erzählung: Haken, Problem, zwei Sätze zum Produkt, Link. */
const erzaehlung = (x, { haken = 2.2, lage = 0, eins = 3, zwei = 3, ende: schluss = 3.6 } = {}) => [
  ['haken', x.hook, haken], ...(lage ? [['lage', x.i.akte[1], lage]] : []), ['eins', x.i.sagt[0], eins], ['zwei', x.i.sagt[1], zwei], ['ende', PROFIL, schluss]
];

module.exports = { ARTIKEL, takte, film, erzaehlung };
