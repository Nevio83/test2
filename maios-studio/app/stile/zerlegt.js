// Zerlegt und Cutaway: Für diese Produkte liegen Einzelteile als Freisteller bereit (teile/<id>, 58 beim Shop-Werkzeug).

const { spur, schlagVon, ende, PROFIL } = require('./hilfen.js');

const spot = (n) => `/Marketing/cgi/spot/${n}.html`, lang = (satz, sonst) => (satz ? satz.dauer : sonst);

const TEILE = {
  56: {
    assets: '/studio/teile/56/', ganz: [640, 712], zubehoerSatz: 'Neun Teile Zubehör sind dabei, für Fliesen, Fugen und Fenster.', nahSatz: 'Der Dampfknopf hat eine Kindersicherung.', kleinSatz: 'In den Tank passen 280 Milliliter Wasser.',
    texte: { titel: 'Dampfreiniger, zerlegt.', z1: 'Was steckt drin?', z2: '9 Teile Zubehör dabei', z3: 'Am Gerät', z4: 'Wasser rein, Dampf raus.' },
    geraet: { stellung1: [540, 900, 1.08], stellung2: [560, 690, .66], stellung_ende: [540, 690, .7] }, nah: { cx: 560, cy: 730, s: 1.34 },
    aufsaetze: [['flaeche', 'Breitbürste', .30], ['rund', 'Rundbürste', .44], ['winkel', 'Winkeldüse', .38], ['fenster', 'Wischer', .42], ['punkt', 'Punktdüse', .26], ['schlauch', 'Schlauch', .24]],
    reihe: { x: [220, 480, 740, 220, 480, 740], y: [1160, 1160, 1160, 1430, 1430, 1430], massstab: 1 },
    etiketten: [{ nr: '07', name: 'Dampfknopf', sub: 'mit Kindersicherung', einstellung: 'nah', anker: [548, 100], linie: 'senkrecht', y: 520, seite: 'links' }, { nr: '08', name: 'Düse', sub: 'rund 3 bar Dampfdruck', einstellung: 'nah', anker: [70, 268], linie: 'senkrecht', y: 1330, seite: 'rechts' },
      { nr: '09', name: 'Wassertank', sub: '280 ml', einstellung: 'klein', anker: [300, 470], linie: 'senkrecht', y: 1400, seite: 'rechts' }],
    schnitt: { koerper: { bild: 'rumpf.png', pos: [0, 114], tiefe: 230 }, teil: { bild: 'teil.png', pos: [270, 0], tiefe: 170, weg: [0, 210, 120], weg_nah: [0, 420, 0], etikett: { nr: '01', name: 'Verschluss', sub: 'hier kommt\ndas Wasser rein', seite: 'rechts', x: 370, y: 690 } }, nehmen: [0, 1, 2, 4], namen: ['Breit', 'Rund', 'Winkel', 'Punkt'], innen: true, kamera: { nah: { ziel: [10, -30, 0], d: 3000 } } },
    cutaway: [{ nr: '06', name: 'Dampfknopf', sub: 'mit\nKindersicherung', anker: [548, 100], seite: 'rechts', x: 640, y: 470 }, { nr: '07', name: 'Wassertank', sub: '280 ml', anker: [250, 590], seite: 'links', x: 90, y: 1430 }]
  },
  58: {
    assets: '/Marketing/cgi/spot/assets/58/', ganz: [654, 535], zubehoerSatz: 'Vier Aufsätze: Kugel, flach, Gabel und Spitze.', nahSatz: 'Der Motor läuft leise, und ein Kabel gibt es nicht.', kleinSatz: 'Klein genug für jede Sporttasche.',
    texte: { titel: 'Massagepistole, zerlegt.', z1: 'Was steckt drin?', z2: '4 Aufsätze dabei', z3: 'Im und am Gerät', z4: 'Klein genug für jede Sporttasche.' },
    geraet: { stellung1: [540, 900, 1.1], stellung2: [560, 770, .82], stellung_ende: [540, 700, .72] }, nah: { cx: 610, cy: 806, s: 1.36 },
    aufsaetze: [['kugel_schaft', 'Kugel'], ['flach', 'Flach'], ['gabel', 'Gabel'], ['spitze', 'Spitze']], teilMitte: [99, 99], reihe: { y: 1368, x: [192, 388, 592, 800], massstab: 1.05 },
    etiketten: [{ nr: '05', name: 'Anzeige', sub: 'digital am Gerät', einstellung: 'nah', bild: 'anzeige.png', mitte: [310, 1336] }, { nr: '06', name: 'Motor', sub: 'bürstenlos,\nleise im Betrieb', einstellung: 'nah', anker: [345, 196], linie: 'senkrecht', y: 1036, seite: 'links' },
      { nr: '07', name: 'Akku', sub: 'kabellos', einstellung: 'klein', anker: [495, 430], linie: 'waagerecht', x: 474, seite: 'links' }], masse: { laenge: 'ca. 17,5 cm', hoehe: 'ca. 14 cm' },
    schnitt: { koerper: { bild: 'koerper.png', pos: [197, 27], tiefe: 170 }, teil: { bild: 'teil_rund.png', pos: [12, 0], tiefe: 180, weg: [-240, 40, 240], etikett: { nr: '01', name: 'Kugel', sub: 'einer von 4 Aufsätzen', seite: 'links' }, reihe: [-345, -470, 160], form: 'kugel' }, nehmen: [1, 2, 3], plaetze: [-115, 115, 345] },
    cutaway: [{ nr: '05', name: 'Motor', sub: 'bürstenlos,\nleise im Betrieb', anker: [380, 120], seite: 'links', x: 70, y: 520 }, { nr: '06', name: 'Akku', sub: 'kabellos', anker: [470, 430], seite: 'links', x: 70, y: 1330 }]
  },
  60: {
    assets: '/studio/teile/60/', ganz: [290, 1072], zubehoerSatz: 'Vier Kämme sind dabei, von anderthalb bis vier Millimeter.', nahSatz: 'Oben sitzt die T-Klinge für saubere Konturen.', kleinSatz: 'Das Gehäuse ist graviertes Metall.',
    texte: { titel: 'Bartschneider, zerlegt.', z1: 'Was steckt drin?', z2: '4 Kämme zum Aufstecken', z3: 'Am Gerät', z4: 'Außen graviertes Metall.' },
    geraet: { stellung1: [540, 910, .8], stellung2: [540, 750, .52], stellung_ende: [540, 700, .5] }, nah: { cx: 540, cy: 780, s: 1.36 },
    aufsaetze: [['k15', '1,5 mm', .46], ['k2', '2 mm', .46], ['k3', '3 mm', .46], ['k4', '4 mm', .46]], reihe: { y: 1330, x: [180, 390, 600, 810], massstab: 1 },
    etiketten: [{ nr: '05', name: 'T-Klinge', sub: 'für Konturen', einstellung: 'nah', anker: [250, 26], linie: 'waagerecht', x: 700, seite: 'rechts' }, { nr: '06', name: 'LCD-Anzeige', sub: 'am Gerät', einstellung: 'nah', anker: [100, 930], linie: 'waagerecht', x: 390, seite: 'links' },
      { nr: '07', name: 'Gehäuse', sub: 'graviertes Metall', einstellung: 'klein', anker: [200, 560], linie: 'waagerecht', x: 700, seite: 'rechts' }],
    schnitt: { koerper: { bild: 'rumpf.png', pos: [54, 240], tiefe: 170 }, teil: { bild: 'teil.png', pos: [0, 0], tiefe: 90, weg: [0, 190, 90], weg_nah: [0, 420, 0], etikett: { nr: '01', name: 'T-Klinge', sub: 'für Konturen', seite: 'rechts' } }, nehmen: [0, 1, 2, 3], innen: true, kamera: { nah: { ziel: [150, -40, 0], az: 12, el: 4, d: 3900 } } },
    cutaway: [{ nr: '06', name: 'Gehäuse', sub: 'graviertes\nMetall', anker: [215, 560], seite: 'links', x: 640, y: 760 }, { nr: '07', name: 'LCD-Anzeige', sub: 'am Gerät', anker: [180, 930], seite: 'links', x: 640, y: 1240 }]
  }
};

/** Zubehörbilder liegen in doppelter Größe vor, die Vorlage rechnet in Bildpunkten: daher eigene, kleinere Fassungen. */
const zubehoer = (T, [bild, name]) => ({ bild: `${bild}.png`, name });

async function zerlegt({ p, i, sage }) {
  const T = TEILE[p.id], stueck = 'ruhig', B = schlagVon(stueck), saetze = [`${T.texte.titel} ${T.texte.z1}`, T.zubehoerSatz, T.nahSatz, T.kleinSatz, PROFIL], s = [];
  for (const satz of saetze) s.push(await sage(satz));
  const N = [4, 3, 3, 3].map((n, k) => Math.max(n, Math.ceil((lang(s[k], 0) + .35) / B))), ab = N.reduce((l, n) => [...l, l[l.length - 1] + n], [0]).map((n) => n * B);
  return {
    vorlage: spot('zerlegt'), musik: { stueck }, titelbild: 1.6, klangDb: 4, hook: T.texte.titel,
    cfg: {
      produkt: p.id, produktwort: i.wort, assets: T.assets, schlag: B, schlaege: N, texte: T.texte, geraet: T.geraet, nah: T.nah, reihe: T.reihe,
      aufsaetze: T.aufsaetze.map((a, k) => ({ ...zubehoer(T, a), ...(a[2] ? { skal: a[2] } : {}), ...(k === 0 && T.teilMitte ? { teil_mitte: T.teilMitte } : {}) })),
      etiketten: T.etiketten, ...(T.masse ? { masse: T.masse } : {}), ende: { ...ende(p), dauer: Math.max(3, lang(s[4], 0) + 1.2) }
    },
    sprache: spur([.15, s[0]], [ab[1] + .15, s[1]], [ab[2] + .15, s[2]], [ab[3] + .15, s[3]], [ab[4] + .5, s[4]])
  };
}

async function cutaway({ p, i, sage }) {
  const T = TEILE[p.id], S = T.schnitt, stueck = 'ruhig', B = schlagVon(stueck), R = Math.max(...T.ganz), hook = 'Ein Tipp, alles zerlegt.';
  const s1 = await sage(hook), s2 = await sage(T.zubehoerSatz), s3 = await sage(T.nahSatz), s4 = await sage(PROFIL);
  const tipp = Math.max(1.5, Math.ceil((lang(s1, 0) + .1) / B * 2) / 2), explosion = tipp + 4.5, nah = explosion + Math.max(5, Math.ceil((lang(s2, 0) + .5) / B)), zusammen = nah + Math.max(4, Math.ceil((lang(s3, 0) + .4) / B)), T_ende = zusammen * B + .9;
  const plaetze = S.plaetze || S.nehmen.map((_, k) => Math.round((k - (S.nehmen.length - 1) / 2) * .36 * R));
  return {
    vorlage: spot('cutaway'), musik: { stueck }, titelbild: 1, klangDb: 2, hook,
    cfg: {
      produkt: p.id, produktwort: i.wort, assets: T.assets, schlag: B, takte: { tipp, explosion, nah, zusammen }, texte: { hook, zeile: 'Was ist dabei?' }, ganz: T.ganz, koerper: S.koerper, teile: [{ name: 'teil', ...S.teil }],
      zubehoer: S.nehmen.map((n, k) => ({ bild: `${T.aufsaetze[n][0]}.png`, nr: `0${k + 2}`, name: S.namen ? S.namen[k] : T.aufsaetze[n][1], hoehe: Math.round(S.hoehen ? S.hoehen[k] : .36 * R), breite: .3 * R, tiefe: Math.round(.12 * R), ziel: [plaetze[k], Math.round(-.72 * R), Math.round(.25 * R)] })),
      etiketten: T.cutaway, ...(S.innen ? { innen: true, kamera: S.kamera } : {}), ...(T.masse ? { masse: T.masse } : {}), ende: { ...ende(p), dauer: Math.max(2.8, lang(s4, 0) + 1.1) }, effekte: { markiere: 3 }
    },
    sprache: spur([.12, s1], [explosion * B + .3, s2], [nah * B + .25, s3], [T_ende + .4, s4])
  };
}

module.exports = { zerlegt, cutaway, TEILE };
