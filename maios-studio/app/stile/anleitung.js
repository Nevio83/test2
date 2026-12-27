// Bedienungsanleitung: je Schritt der Bildausschnitt und was darin passiert. Stellen in Prozent des Freistellers.
//
// blick  [x, y, Zoom]: was in der Mitte des Felds steht; 1 = Produkt passt ganz hinein
// tut    Handlungen, siehe TU in leinwand/maler/anleitung.js (hinten: true liegt hinter dem Produkt)
// neuR   Bereich, der zuerst orange ist [x0, y0, x1, y1, rund?]
// teil   Bereich, der sich für sich bewegt; von = Versatz am Anfang
// klang  [Sekunde, Klang, Stärke]

const { spur, PROFIL, schlagVon, ende, freisteller, flach, aufSchlag, textBreite } = require('./hilfen.js');
const { umrisse } = require('./zeichen.js');

const tipp = [[1.02, 'klick']], rein = [[.75, 'hoch', .5], [1.3, 'plopp']];
const SCHRITTE = {
  56: [
    { blick: [50, 30, .8], tut: [{ a: 'fuell', r: [16, 42, 90, 100], ab: 1.25 }, { a: 'rein', p: [54, 4], ding: 'tropfen', von: [0, -190], g: 190 }], klang: [[.8, 'hoch', .5], [1.3, 'platsch', .6], [1.4, 'blubb', .6]] },
    { blick: [58, 78, 1.9], tut: [{ a: 'leuchte', p: [67, 88.5], r: 84, flach: .62, ab: .9 }, { a: 'uhr', feld: [22, 26] }], neuR: [58, 84, 77, 93, 1], klang: [[.9, 'schalter'], [1.2, 'ticken', .6], [1.9, 'blubb', .6]] },
    { blick: [48, 40, .74], tut: [{ a: 'dampf', p: [0, 39], w: 192, lang: 210, ab: 1.12 }, { a: 'druck', p: [85, 27], mal: 1, halten: true }], neuR: [76, 16, 90, 32, 1], klang: [[1.02, 'klick'], [1.15, 'dampf']] }
  ],
  57: [
    { blick: [44, 58, 2.6], tut: [{ a: 'druck', p: [48, 54], mal: 3, takt: .55 }, { a: 'pfeil', p: [0, 73], von: [-250, 0], ab: 1.2 }], neuR: [8, 64, 62, 84], klang: [[1.02, 'klick'], [1.57, 'klick'], [2.1, 'klick']] },
    { blick: [44, 11, 2.7], tut: [{ a: 'zitter', p: [38, 5], r: 120 }, { a: 'uhr', feld: [80, 74], text: '2 Minuten' }], neuR: [0, 0, 100, 10.5], klang: [[.7, 'surren', .8], [1, 'ticken', .5]] },
    { blick: [44, 7.5, 2.3], tut: [{ a: 'strahl', feld: [50, 19], nach: [0, 172], dick: 46, ab: .6 }, { a: 'bleibt', feld: [36.5, 13.5], ding: 'hahn', g: 340, neu: true }], klang: [[.6, 'giessen', .8], [1.6, 'platsch', .5]] }
  ],
  63: [
    { blick: [54, 47, 1.06], tut: [{ a: 'leuchte', p: [57, 24], r: 190, flach: .5, ab: 1.1 }, { a: 'druck', p: [55, 65], mal: 2 }], neuR: [40, 17, 78, 38], klang: [[1.02, 'klick'], [1.77, 'klick']] },
    { blick: [22, 34, 1.12], tut: [{ a: 'reifen', p: [7, 21.5], hinten: true }], neuR: [0, 0, 15, 22], klang: [[.6, 'hoch', .5], [1.12, 'klack']] },
    { blick: [54, 26, 1.7], tut: [{ a: 'leuchte', p: [57, 24], r: 300, flach: .42, ab: .4 }, { a: 'uhr', feld: [22, 80], r: 104 }, { a: 'bleibt', feld: [74, 80], ding: 'stopp', g: 260, neu: true, ab: 1.7 }, { a: 'text', feld: [74, 82.2], s: 'STOPP', px: 60, f: '#fff', ab: 1.7 }], klang: [[.5, 'surren', .8], [1.72, 'stempel', .8]] }
  ],
  76: [
    { blick: [62, 54, 1.55], tut: [{ a: 'dreh', p: [68, 55], r: 150, dick: 34 }], neuR: [58, 48, 78, 62, 1], klang: [[.5, 'klack', .7], [1.55, 'klack', .7]] },
    { blick: [40, 40, 1.12], tut: [{ a: 'rein', p: [25, 48], ding: 'kartoffel', von: [-20, -330], g: 190, mal: 2, streu: 60 }], neuR: [-2, 36, 58, 70, 1], klang: [[.8, 'hoch', .5], [1.3, 'plopp'], [1.8, 'plopp', .8]] },
    { blick: [56, 44, .86], tut: [{ a: 'pfeil', p: [18, 26], von: [0, -230], ab: .6 }, { a: 'rein', p: [76, 78], ding: 'pommes', von: [-110, -120], g: 104, mal: 3, streu: 36, dreh: .6, ohneLinie: true }, { a: 'flach', p: [78, 1], s: 18 }], klang: [[.75, 'druecken', .7], [1.3, 'plopp', .7], [1.8, 'plopp', .7], [2.3, 'plopp', .7]] }
  ],
  77: [
    { blick: [50, 42, .92], tut: [{ a: 'rein', p: [58, 14], ding: 'schale', von: [0, -200], g: 400, bleibt: true }], klang: [[.8, 'hoch', .5], [1.3, 'stellen']] },
    { blick: [38, 74, 1.5], tut: [{ a: 'druck', p: [46, 83.5], mal: 1 }, { a: 'leuchte', p: [33, 74.5], r: 140, flach: .7, ab: 1.15 }], neuR: [16, 59, 50, 90, 1], klang: tipp },
    { blick: [50, 40, .92], tut: [{ a: 'rein', p: [58, 6], ding: 'apfel', von: [0, -190], g: 170, mal: 2, streu: 50, bleibt: true }, { a: 'bleibt', p: [58, 14], ding: 'schale', g: 400 }], klang: [[.8, 'hoch', .5], [1.3, 'plopp'], [1.8, 'plopp', .8]] }
  ],
  84: [
    { blick: [50, 74, 1.7], tut: [{ a: 'fuell', r: [0, 58, 100, 98], ab: 1.25 }, { a: 'rein', p: [104, 72], ding: 'tropfen', von: [230, -190], g: 170 }], klang: [[.8, 'hoch', .5], [1.3, 'platsch', .6], [1.4, 'blubb', .6]] },
    { blick: [46, 45, 2.3], tut: [{ a: 'druck', p: [28, 41.5], mal: 3, takt: .55 }], neuR: [6, 37, 48, 48.5, 1], klang: [[1.02, 'klick'], [1.57, 'klick'], [2.1, 'klick']] },
    { blick: [10, 14, 1.75], tut: [{ a: 'bleibt', feld: [19, 38], ding: 'zahn', g: 330 }, { a: 'strahl', p: [34, .6], nach: [-222, 52], fall: 14, dick: 14, ab: .7 }], klang: [[.7, 'giessen', .8], [1.4, 'platsch', .5]] }
  ],
  85: [
    { blick: [52, 38, .9], tut: [{ a: 'fuell', r: [4, 46, 98, 98], ab: 1.25 }, { a: 'rein', p: [80, 13], ding: 'tropfen', von: [150, -170], g: 170 }], klang: [[.8, 'hoch', .5], [1.3, 'platsch', .6], [1.4, 'blubb', .6]] },
    { blick: [16, 28, 1.02], tut: [{ a: 'spray', p: [13, 9.5], w: 188, lang: 330, ab: 1.12 }, { a: 'druck', p: [0, 52], von: -1, mal: 1, halten: true, steil: -.3 }], neuR: [0, 22, 15, 70], klang: [[1.02, 'klick'], [1.14, 'dampf', .7]] },
    { blick: [50, 50, .72], kipp: { um: [50, 50], w: 74, dx: -60, dy: -90 }, tut: [{ a: 'strahl', feld: [69, 43], nach: [5, 440], dick: 20, ab: 1.05, farbe: '#C5450F' }], klang: [[.5, 'wisch', .5], [1.05, 'giessen']] }
  ],
  90: [
    { blick: [48, 55, 2.6], tut: [{ a: 'druck', p: [36, 55], mal: 2 }], neuR: [6, 49, 62, 60.5, 1], klang: [[1.02, 'klick'], [1.77, 'klick']] },
    { blick: [48, 10, 2.7], tut: [{ a: 'zitter', p: [44, 5], r: 120 }, { a: 'uhr', feld: [80, 74], text: '2 Minuten' }], neuR: [0, 0, 100, 10.5], klang: [[.7, 'surren', .8], [1, 'ticken', .5]] },
    { blick: [48, 50, 1.7], tut: [{ a: 'bleibt', feld: [21, 22], ding: 'sonne', g: 310, neu: true, ab: .3 }, { a: 'druck', p: [36, 55], mal: 1 }], klang: [[.4, 'morgen', .7], [1.02, 'klick']] }
  ],
  92: [
    { blick: [48, 36, .84], tut: [{ a: 'fuell', r: [2, 40, 82, 97], ab: 1.25 }, { a: 'rein', p: [42, 0], ding: 'tropfen', von: [0, -180], g: 190 }], klang: [[.8, 'hoch', .5], [1.3, 'platsch', .6], [1.4, 'blubb', .6]] },
    { blick: [80, 72, 1.3], tut: [{ a: 'pfeil', p: [93, 76], von: [0, -210], ab: .5 }, { a: 'druck', p: [92, 77], mal: 1, steil: -.2 }, { a: 'leuchte', p: [92, 79], r: 70, ab: 1.2 }], neuR: [79, 74, 95, 84], klang: [[1.02, 'schalter'], [1.6, 'blubb', .6]] },
    { blick: [36, 45, 1.2], tut: [{ a: 'dampf', p: [3, 14], w: 250, lang: 250, ab: .2 }, { a: 'lupe', p: [42, 59], r: 172 }], neuR: [28, 47, 56, 72, 1], klang: [[.5, 'plopp'], [.9, 'dampf', .5]] }
  ],
  98: [
    { blick: [50, 24, 1.25], teil: { r: [0, 0, 100, 19.5], von: [0, -190] }, tut: [{ a: 'pfeil', p: [128, 20], von: [0, -230], ab: .5 }], klang: [[.75, 'hoch', .4], [1.15, 'klack']] },
    { blick: [50, 50, 1.3], tut: [{ a: 'bleibt', feld: [17, 30], ding: 'tropfen', g: 200, neu: true, ab: .4 }, { a: 'bleibt', feld: [17, 62], ding: 'sonne', g: 230, neu: true, ab: .7 }, { a: 'druck', p: [50, 51.5], mal: 1 }, { a: 'zitter', p: [50, 9], r: 230 }], neuR: [36, 47, 64, 56, 1], klang: [[.42, 'platsch', .5], [1.02, 'klick'], [1.2, 'surren', .7]] },
    { blick: [50, 21, 1.2], teil: { r: [0, 0, 100, 19.5], von: [0, -150], zurueck: true, ab: 1 }, tut: [{ a: 'dreh', p: [50, 24], r: 300, flach: .3, w: 200, bogen: -230, dick: 34 }], klang: [[.5, 'wisch', .5], [1.05, 'klack'], [1.3, 'hoch', .5]] }
  ],
  110: [
    { blick: [54, 62, .92], teil: { r: [30, 71, 101, 101], von: [0, 210] }, tut: [{ a: 'pfeil', p: [18, 80], von: [0, 210], ab: .5 }], klang: [[.75, 'hoch', .4], [1.15, 'klack']] },
    { blick: [18, 20, 1.3], tut: [{ a: 'rein', p: [-9, 15.5], ding: 'bit', von: [-260, 0], g: 200, bleibt: true, ohneLinie: true }, { a: 'dreh', p: [16, 15], r: 190, flach: 1, w: 215, bogen: 110, dick: 34 }], neuR: [0, 7, 36, 26], klang: [[.8, 'wisch', .4], [1.3, 'klack'], [1.6, 'klack', .6]] },
    { blick: [32, 28, 1], tut: [{ a: 'bleibt', p: [-9, 15.5], ding: 'bit', g: 155 }, { a: 'zitter', p: [-16, 15.5], r: 80 }, { a: 'druck', p: [46, 38], von: -1, mal: 1, halten: true, steil: .55 }], neuR: [44, 30, 58, 46, 1], klang: [[1.02, 'klick'], [1.15, 'surren']] }
  ],
  113: [
    { blick: [47, 32, .92], tut: [{ a: 'pfeil', p: [26, 20], von: [-215, 40], ab: .4 }, { a: 'pfeil', p: [73, 20], von: [215, 40], ab: .6 }], neuR: [22, 12, 42, 28], klang: [[.45, 'wisch', .5], [.65, 'wisch', .5], [1.2, 'klack']] },
    { blick: [26, 72, 1.15], tut: [{ a: 'dreh', p: [16, 76], r: 250, w: 150, bogen: -120, dick: 38 }], neuR: [2, 64, 26, 99, 1], klang: [[.5, 'klack', .6], [1.55, 'klack', .6]] },
    { blick: [18, 60, .84], tut: [{ a: 'licht', p: [13, 85], w: 166, eng: .1, weit: .42, hinten: true }, { a: 'dreh', p: [13.5, 85], r: 150, w: -160, bogen: 230, dick: 30 }], neuR: [2, 68, 26, 99, 1], klang: [[.9, 'schalter'], [1.4, 'schimmer', .6]] }
  ]
};
/** Welche drei Teile auf dem Titel eine Nummer bekommen und wo die Nummer steht (Bruchteil des Felds). */
const NUMMERN = {
  56: [[0, .2, .1], [1, .1, .22], [3, .92, .2]], 57: [[0, .68, .12], [1, .26, .42], [2, .7, .72]], 63: [[0, .9, .22], [1, .9, .74], [2, .1, .34]], 76: [[0, .9, .14], [1, .14, .2], [2, .9, .4]],
  77: [[0, .14, .14], [1, .12, .9], [2, .74, .92]], 84: [[0, .68, .12], [1, .26, .36], [2, .72, .66]], 85: [[0, .16, .12], [1, .12, .56], [2, .86, .16]], 90: [[0, .7, .12], [1, .26, .5], [2, .7, .8]],
  92: [[0, .1, .84], [1, .16, .08], [4, .9, .92]], 98: [[0, .8, .1], [1, .8, .5], [2, .2, .82]], 110: [[0, .12, .4], [1, .9, .4], [3, .16, .84]], 113: [[0, .12, .46], [1, .12, .1], [2, .9, .2]]
};
const FEST = { 57: [[42, 5, 'Bürstenkopf'], [36, 54, 'Einschalten'], [40, 74, '5 Putzmodi']], 85: [[13, 10, 'Düse'], [6, 45, 'Hier drückst du'], [80, 15, 'Weite Öffnung']] };

const lang = (satz, sonst) => (satz ? satz.dauer : sonst);

/** Die Kaffeepresse hat ihr eigenes, von Hand gezeichnetes Blatt (Marketing/cgi/spot/anleitung.html). */
async function kaffeepresse({ p, sage }) {
  const s = []; for (const t of ['Diese Kaffeemaschine hat keinen Stecker.', 'Das ist kein Fehler.', 'Im Karton ist die Presse.', 'Kapseln, Wasser und Tasse hast du schon.', 'Eins: Kapsel einlegen.', 'Zwei: Wasser rein.', 'Drei: Drücken.', 'Mit der Hand.', 'Vier: Tasse festhalten.', 'Kollegen sind schnell.', 'Fertig.', 'Kein Strom, kein Akku.', PROFIL]) s.push(await sage(t));
  const d = s.map((x) => lang(x, 0)), z = {};
  z.kreuz = Math.max(1.75, d[0] - .7); z.fehler = Math.max(2.6, d[0] + .25); z.karton = z.fehler + Math.max(1, d[1] + .1); z.schon = z.karton + Math.max(1.4, d[2] + .1);
  z.s1 = z.schon + Math.max(2.8, d[3] + .35); z.s2 = z.s1 + Math.max(2.3, d[4] + .5); z.s3 = z.s2 + Math.max(2.8, d[5] + .5); z.hand = z.s3 + Math.max(1.4, d[6] + .1); z.s4 = z.s3 + Math.max(3, z.hand - z.s3 + d[7] + .35);
  z.koll = z.s4 + Math.max(1.85, d[8] + .1); z.uebersicht = z.koll + Math.max(2.45, d[9] + .6); z.stempel = z.uebersicht + .8; z.zurueck = z.stempel + 1.1; z.strom = z.zurueck + .2; z.foto = z.strom + 1.2; z.preis = z.foto + Math.max(.5, d[11] - 1.1); z.link = z.preis + .7;
  const ab = [.05, z.fehler + .05, z.karton + .05, z.schon + .05, z.s1 - .25, z.s2 - .25, z.s3 - .25, z.hand, z.s4 - .25, z.koll, z.stempel - .08, z.strom, z.link];
  return {
    vorlage: '/Marketing/cgi/spot/anleitung.html', musik: { stueck: 'neugier' }, titelbild: z.kreuz + .3, hook: 'Diese Kaffeemaschine hat keinen Stecker.',
    cfg: { produkt: p.id, wort: 'Kapsel-Kaffeepresse', dauer: Math.max(z.link + 2.55, z.link + d[12] + .5), zittern: true, beleg: ['Kapsel einlegen, Wasser rein, von Hand drücken', 'ohne Strom und Akku'], zeiten: z },
    sprache: spur(...s.map((satz, n) => [ab[n], satz]))
  };
}

async function anleitung({ p, i, hook, sage, saat }) {
  if (p.id === 86) return kaffeepresse({ p, sage });
  if (!SCHRITTE[p.id]) throw new Error('Für dieses Produkt gibt es keine Anleitung.');
  const stueck = saat % 2 ? 'neugier' : 'lofi', schlag = schlagVon(stueck), [z1, z2 = ''] = hook.split('|'), ganz = `${i.der[0].toUpperCase()}${i.der.slice(1)} ${i.wort}`;
  const s0 = await sage(flach(hook)), s1 = await sage(`Im Karton: ${i.der} ${i.wort}.`), S = []; for (const [n, s] of i.schritte.entries()) S.push(await sage(`${['Eins', 'Zwei', 'Drei'][n]}: ${s}.`));
  const s5 = await sage(i.sagt[0]), s6 = await sage('Fertig.'), s7 = await sage(PROFIL);
  const Z = { teile: Math.max(1.1, lang(s0, 0) * .55) };
  Z.karton = aufSchlag(Math.max(3.3, lang(s0, 0) + .6), schlag);
  Z.gut = Z.karton + Math.max(1.55, lang(s1, 0) + .1);
  let t = aufSchlag(Z.gut + 1.9, schlag);
  Z.schritte = S.map((s) => { const ab = t; t = aufSchlag(ab + Math.max(2.55, lang(s, 0) + 1), schlag); return ab; });
  Z.vier = t; Z.takt = Math.max(.42, Math.min(.8, (lang(s5, 0) - .4) / 4));
  Z.uebersicht = aufSchlag(Z.vier + Math.max(.9 + 4 * Z.takt + .3, lang(s5, 0) + .45), schlag);
  Z.stempel = Z.uebersicht + .85; Z.zurueck = aufSchlag(Z.stempel + 1.05, schlag); Z.foto = Z.zurueck + 1.05; Z.preis = Z.foto + .5; Z.link = Z.preis + .6;
  const dauer = Math.max(Z.link + 1.9, Z.link + lang(s7, 0) + .5), teile = FEST[p.id] || i.teile, w = (s) => textBreite(s, 1);
  const zweizeilig = (s, breite, px) => { if (w(s) * px <= breite) return [s]; const v = s.split(' '); let gut = [s], best = 1e9; for (let k = 1; k < v.length; k++) { const a = [v.slice(0, k).join(' '), v.slice(k).join(' ')], m = Math.max(...a.map(w)); if (m < best) { best = m; gut = a; } } return gut; };
  const name = zweizeilig(p.name.replace(/, /, ', '), 830, 81), px = (z, breite, hoechst) => Math.min(hoechst, Math.floor(breite / Math.max(...z.map(w))));
  return {
    vorlage: '/studio/leinwand.html', musik: { stueck }, titelbild: Z.karton - .7,
    cfg: {
      stil: 'anleitung', produkt: p.id, wort: i.wort, ganz, foto: freisteller(p.id), dauer, schlag, saat, z: Z,
      hook: [z1, z2].filter(Boolean), hookPx: px([z1, z2], 830, 86), name, namePx: px(name, 830, 81), ende: ende(p),
      teile: NUMMERN[p.id].map(([n, x, y]) => [...teile[n].slice(0, 3), x, y]), fakten: i.fakten.slice(0, 2).map((s) => s[0].toUpperCase() + s.slice(1)),
      schritte: SCHRITTE[p.id].map((s, n) => { const zeilen = zweizeilig(`${i.schritte[n]}.`, 670, 74); return { ...s, zeilen, px: px(zeilen, 670, 74) }; }),
      vier: [i.vier[0], ...i.vier.slice(1).map(([n, z]) => [n, umrisse(z)])], vierPx: 81
    },
    sprache: spur([.1, s0], [Z.karton + .05, s1], ...S.map((s, n) => [Z.schritte[n], s]), [Z.vier + .1, s5], [Z.stempel - .1, s6], [Z.link, s7])
  };
}

module.exports = { anleitung, ANLEITUNG: [86, ...Object.keys(SCHRITTE).map(Number)] };
