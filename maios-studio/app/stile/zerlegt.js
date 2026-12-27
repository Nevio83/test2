// Zerlegt und Cutaway: Jedes Produkt geht an seinen eigenen Fugen auseinander (schnitte.js). Für drei liegt außerdem echtes Zubehör
// als Freisteller bereit (teile/<id>, 58 beim Shop-Werkzeug).

const { spur, schlagVon, ende, flach, freisteller, PROFIL } = require('./hilfen.js');
const { film } = require('./neue/geruest.js');
const { schnitt } = require('./schnitte.js');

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

/** Mit echtem Zubehör, so wie im Menü. */
async function mitZubehoer(x, T) {
  const { p, i, sage } = x, stueck = x.stueck('ruhig', 'edel', 'lofi', 'neugier'), B = schlagVon(stueck), titel = x.text('haken', T.texte.titel), saetze = [`${flach(titel)} ${T.texte.z1}`, T.zubehoerSatz, T.nahSatz, T.kleinSatz, PROFIL], s = [];
  for (const satz of saetze) s.push(await sage(satz));
  const N = [4, 3, 3, 3].map((n, k) => Math.max(n, Math.ceil((lang(s[k], 0) + .35) / B))), ab = N.reduce((l, n) => [...l, l[l.length - 1] + n], [0]).map((n) => n * B);
  return {
    vorlage: spot('zerlegt'), musik: { stueck }, titelbild: 1.6, klangDb: 4, hook: flach(titel),
    cfg: {
      produkt: p.id, produktwort: i.wort, assets: T.assets, schlag: B, schlaege: N, texte: { ...T.texte, titel: flach(titel) }, geraet: T.geraet, nah: T.nah, reihe: T.reihe,
      aufsaetze: T.aufsaetze.map((a, k) => ({ ...zubehoer(T, a), ...(a[2] ? { skal: a[2] } : {}), ...(k === 0 && T.teilMitte ? { teil_mitte: T.teilMitte } : {}) })),
      etiketten: T.etiketten, ...(T.masse ? { masse: T.masse } : {}), ende: { ...ende(p), dauer: Math.max(3, lang(s[4], 0) + 1.2) }
    },
    sprache: spur([.15, s[0]], [ab[1] + .15, s[1]], [ab[2] + .15, s[2]], [ab[3] + .15, s[3]], [ab[4] + .5, s[4]])
  };
}

/** Nummern der Angaben, die nicht schon als Schild im Bild stehen. */
const gleich = (a, b) => { const [x, y] = [a, b].map((s) => s.toLowerCase().replace(/ und |, /g, ' ')); return x.includes(y) || y.includes(x); };
const neues = (i, schilder) => { const l = [0, 1, 2, 3].filter((n) => !schilder.some((s) => s && gleich(s, i.fakten.roh[n]))); return l.length > 1 ? l : [0, 1, 2]; };

/** Alle Produkte: Der Freisteller geht an seinen eigenen Fugen auseinander (schnitte.js, Maler leinwand/maler/zerlegt.js). */
async function zerlegt(x) {
  const { p, i } = x, T = TEILE[p.id];
  if (T && x.wahl('art', ['zubehoer', 'fugen', 'fugen'], 'produkt') === 'zubehoer') return mitZubehoer(x, T);
  const { stuecke, rest } = schnitt(p.id, i.teile), hook = x.wahl('titel', [true, false, false]) ? x.text('haken', `${i.wort}, zerlegt.`) : x.hook;
  // Die Kamera sieht sich an, was noch kein Schild hat; sonst zwei der Stücke
  const namen = stuecke.map((s, n) => ({ ...s, n })).filter((s) => s.name), mitte = (f) => [0, 1].map((k) => f.reduce((m, q) => m + q[k], 0) / f.length);
  const orte = [...x.wahl('halt', [rest, [...rest].reverse()], 'produkt').map(([a, b, text]) => ({ x: a, y: b, text, stueck: -1 })), ...namen.map((s) => ({ stueck: s.n, ...(([a, b]) => ({ x: a, y: b }))(s.anker || mitte(s.form)) }))].slice(0, 2);
  // Darunter eine Angabe, die nicht dasselbe noch einmal sagt
  const offen = neues(i, orte.map((o) => o.text));
  const halt = orte.map((o) => { const angabe = i.fakten[offen.shift()]; return { ...o, text: o.text || angabe, ...(o.text && { sub: angabe }) }; });
  return film(x, 'zerlegt', {
    stueck: ['ruhig', 'edel', 'lofi', 'neugier'], hook: flach(hook), titelbild: 1.6, klangDb: 3, fakten: 0,
    szenen: [['haken', hook, 2.6], ['teile', i.sagt[0], 2 + .35 * stuecke.length], ['nah', i.sagt[1], 3.4], ['zusammen', null, 1.9], ['ende', PROFIL, 3.2]],
    cfg: { hook, stuecke, halt, drehen: x.wahl('drehen', [false, true, true, false]), frage: x.text('frage', x.wahl('frage', ['Was steckt drin?', 'Einmal auseinander, bitte.', 'Teil für Teil.', 'Sieh mal genau hin.', 'Und jetzt alle Teile.'])), schluss: i.akte[4] }
  });
}

/** Der Teil, den beide Fassungen von Cutaway gemeinsam haben: Takte nach den Sätzen, Haken, Schlusskarte. */
async function dreh3d(x, saetze, teile) {
  const { p, i, sage } = x, stueck = x.stueck('ruhig', 'neugier', 'edel', 'lofi'), B = schlagVon(stueck), s = [];
  for (const satz of saetze) s.push(await sage(satz && flach(satz)));
  const takt = (n, satz, luft) => Math.max(n, Math.ceil((lang(satz, 0) + luft) / B)), sek = (n) => Math.ceil(n * x.mal / B);
  const tipp = Math.max(1.5, Math.ceil((lang(s[0], 0) + .1) / B * 2) / 2), explosion = tipp + sek(2.8), nah = explosion + takt(sek(2.6 + .3 * teile), s[1], .5), zusammen = nah + takt(sek(2.7), s[2], .4), T_ende = zusammen * B + .9;
  return {
    vorlage: spot('cutaway'), musik: { stueck }, titelbild: 1, klangDb: 2, hook: flach(saetze[0]),
    cfg: {
      produkt: p.id, produktwort: i.wort, schlag: B, takte: { tipp, explosion, nah, zusammen }, ende: { ...ende(p), dauer: Math.max(2.8, lang(s[3], 0) + 1.1) },
      texte: { hook: saetze[0], zeile: x.text('frage', x.wahl('frage', ['Was ist dabei?', 'Was steckt drin?', 'Einmal aufmachen, bitte.', 'Tipp mal drauf.', 'Teil für Teil.'])) }
    },
    sprache: spur([.12, s[0]], [explosion * B + .3, s[1]], [nah * B + .25, s[2]], [T_ende + .4, s[3]])
  };
}

/** Mit echtem Zubehör, so wie im Menü. */
async function cutawayZubehoer(x, T) {
  const S = T.schnitt, R = Math.max(...T.ganz), plan = await dreh3d(x, [x.text('haken', 'Ein Tipp, alles zerlegt.'), T.zubehoerSatz, T.nahSatz, PROFIL], S.nehmen.length + 1);
  const plaetze = S.plaetze || S.nehmen.map((_, k) => Math.round((k - (S.nehmen.length - 1) / 2) * .36 * R));
  Object.assign(plan.cfg, {
    assets: T.assets, ganz: T.ganz, koerper: S.koerper, teile: [{ name: 'teil', ...S.teil }],
    zubehoer: S.nehmen.map((n, k) => ({ bild: `${T.aufsaetze[n][0]}.png`, nr: `0${k + 2}`, name: S.namen ? S.namen[k] : T.aufsaetze[n][1], hoehe: Math.round(S.hoehen ? S.hoehen[k] : .36 * R), breite: .3 * R, tiefe: Math.round(.12 * R), ziel: [plaetze[k], Math.round(-.72 * R), Math.round(.25 * R)] })),
    etiketten: T.cutaway, ...(S.innen ? { innen: true, kamera: S.kamera } : {}), ...(T.masse ? { masse: T.masse } : {})
  });
  return plan;
}

// Wie dick ein Gerät im Vergleich zu seiner längsten Seite ist; flache Sachen bleiben flach
const TIEFE = { 105: .05, 77: .1, 84: .08, 63: .1, 106: .14, 116: .12, 118: .12 };

/** Alle Produkte in 3D: Der Freisteller bekommt Tiefe und geht auf einen Tipp an seinen Fugen auseinander. */
async function cutaway(x) {
  const { p, i } = x, T = TEILE[p.id];
  if (T && x.wahl('art', ['zubehoer', 'fugen', 'fugen'], 'produkt') === 'zubehoer') return cutawayZubehoer(x, T);
  const { stuecke, rest } = schnitt(p.id, i.teile), hook = x.wahl('titel', [true, false, false]) ? x.text('haken', 'Ein Tipp, alles zerlegt.') : x.hook;
  // Angetippt wird ein Stück mit Namen, bei jedem Video ein anderes
  const mit = stuecke.filter((s) => s.name), erstes = x.wahl('erstes', mit.length ? mit : stuecke, 'produkt'), reihe = [erstes, ...mit.filter((s) => s !== erstes), ...stuecke.filter((s) => !s.name && s !== erstes)];
  const stellen = x.wahl('halt', [rest, [...rest].reverse()], 'produkt').slice(0, 2), offen = neues(i, [...stellen.map((q) => q[2]), ...mit.map((s) => s.name)]);
  const plan = await dreh3d(x, [hook, i.sagt[0], i.sagt[1], PROFIL], stuecke.length);
  Object.assign(plan.cfg, {
    foto: freisteller(p.id), tiefe: TIEFE[p.id] || .2, innen: true, stuecke: reihe, spiegel: x.wahl('seite', [false, true]), assets: '',
    etiketten: stellen.length ? stellen.map(([a, b, name]) => ({ name, sub: i.fakten[offen.shift()], anker: [a, b] })) : [{ name: i.fakten[offen.shift()], anker: null }]
  });
  return plan;
}

module.exports = { zerlegt, cutaway, TEILE };
