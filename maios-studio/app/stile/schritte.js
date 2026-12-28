// Bedienungsanleitung: je Schritt der Bildausschnitt und was darin passiert. Stellen in Prozent des Freistellers.
//
// blick   [x, y, Zoom]: was in der Mitte des Felds steht; 1 = Produkt passt ganz hinein
// tut     Handlungen, siehe TU in leinwand/maler/anleitung.js (hinten: true liegt hinter dem Produkt); ding aus leinwand/dinge.js, zeichen aus zeichen.js
// neuR    Bereich, der zuerst orange ist: [x0, y0, x1, y1, rund?] oder ein Umriss [[x, y], …]
// stueck  Stücke aus schnitte.js, die an ihren Platz kommen: Nummer oder [Nummer, { zurueck, winkel und um: klappt, weg: fehlt noch }]
// teil    Bereich, der sich für sich bewegt; von = Versatz am Anfang
// klang   [Sekunde, Klang, Stärke]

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
    { blick: [50, 50, .72], kipp: { um: [50, 50], w: 74, dx: -60, dy: -90 }, tut: [{ a: 'strahl', feld: [69, 43], nach: [5, 440], dick: 20, ab: 1.05, farbe: 'neu' }], klang: [[.5, 'wisch', .5], [1.05, 'giessen']] }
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
  ],
  58: [
    { blick: [24, 24, 1.15], tut: [{ a: 'lupe', p: [15, 19], r: 215 }], neuR: [0, 0, 31, 39, 1], klang: [[.5, 'plopp']] },
    { blick: [18, 22, 1.2], stueck: [0], klang: [[.75, 'wisch', .5], [1.2, 'klack']] },
    { blick: [44, 38, .92], tut: [{ a: 'zitter', p: [15, 19], r: 150 }, { a: 'leuchte', p: [79, 22], r: 150, flach: .45, ab: .9 }], neuR: [63, 16, 95, 29], klang: [[.8, 'klick'], [.95, 'surren']] }
  ],
  59: [
    { blick: [50, 28, .94], tut: [{ a: 'bleibt', feld: [50, 21], ding: 'handy', g: 300, neu: true, ab: .3 }, { a: 'leuchte', p: [30, 20], r: 96, flach: .5, ab: 1.05 }], neuR: [[21, 22], [33, 13], [39, 19], [27, 28]], klang: [[.35, 'plopp'], [1.05, 'pieps']] },
    { blick: [48, 34, .98], tut: [{ a: 'rein', p: [30, 38], ding: 'fuss', von: [0, -250], g: 290, bleibt: true }, { a: 'rein', p: [64, 28], ding: 'fuss', von: [0, -250], g: 290, bleibt: true }], klang: [[.8, 'hoch', .5], [1.3, 'stellen']] },
    { blick: [38, 34, 1.5], tut: [{ a: 'lupe', p: [30, 20], r: 190 }], neuR: [[21, 22], [33, 13], [39, 19], [27, 28]], klang: [[.5, 'plopp'], [1, 'ting', .6]] }
  ],
  60: [
    { blick: [50, 50, .86], tut: [[18, 26], [18, 70], [82, 26], [82, 70]].map((feld, n) => ({ a: 'bleibt', feld, ding: 'kamm', g: 190 + 14 * n, neu: n === 2, ab: .3 + n * .2 })), klang: [[.3, 'plopp', .7], [.5, 'plopp', .7], [.7, 'plopp', .7], [.9, 'plopp', .7]] },
    { blick: [50, 6, 2], tut: [{ a: 'rein', p: [50, -1], ding: 'kamm', von: [0, -230], g: 330, dreh: Math.PI, bleibt: true }], klang: [[.8, 'hoch', .5], [1.3, 'klack']] },
    { blick: [50, 14, 1.7], tut: [{ a: 'zitter', p: [50, 3], r: 190 }, { a: 'pfeil', p: [150, 6], von: [0, 300], ab: .5 }], neuR: [-3, -2, 103, 9], klang: [[.7, 'surren', .8]] }
  ],
  61: [
    { blick: [66, 60, 1.35], tut: [{ a: 'bleibt', p: [38, 66], ding: 'buchse', g: 300 }, { a: 'pfeil', p: [58, 26], von: [240, 0], ab: .5 }], neuR: [53, 48, 80, 80], klang: [[.75, 'wisch', .5], [1.15, 'klack']] },
    { blick: [18, 34, 1.5], tut: [{ a: 'bleibt', feld: [50, 21], ding: 'handy', g: 320, neu: true, ab: .3 }, { a: 'leuchte', p: [14, 82], r: 60, ab: 1.05 }], neuR: [10, 74, 18, 90, 1], klang: [[.35, 'plopp'], [1.05, 'pieps']] },
    { blick: [50, -20, .74], tut: [{ a: 'rein', feld: [48, 36], zeichen: 'auto', von: [560, 0], g: 500, bleibt: true, ohneLinie: true }], klang: [[.8, 'wisch'], [1.3, 'ting', .6]] }
  ],
  62: [
    { blick: [50, 50, .72], tut: [{ a: 'bleibt', feld: [50, 50], ding: 'gitter', g: 760, hinten: true }, { a: 'pfeil', p: [108, 26], von: [230, 0], ab: .5 }], klang: [[.7, 'wisch', .5], [1.15, 'klack']] },
    { blick: [52, 36, .74], tut: [{ a: 'rein', p: [52, 50], ding: 'handy', von: [0, -400], g: 470, bleibt: true }], klang: [[.8, 'hoch', .5], [1.3, 'stellen', .7]] },
    { blick: [50, 48, .78], stueck: [[1, { ab: .8 }], [3, { ab: .8 }]], tut: [{ a: 'leuchte', p: [52, 25], r: 150, ab: 1.4 }], klang: [[.8, 'surren', .6], [1.3, 'klack'], [1.45, 'ting', .6]] }
  ],
  65: [
    { blick: [50, 70, .92], tut: [{ a: 'rein', p: [50, 107], ding: 'kabel', von: [0, 190], g: 240, bleibt: true, ohneLinie: true }], klang: [[.8, 'wisch', .5], [1.3, 'klack']] },
    { blick: [50, 40, .8], tut: [{ a: 'rein', p: [50, 48], ding: 'handy', von: [0, -330], g: 500, bleibt: true }, { a: 'leuchte', p: [50, 50], r: 330, ab: 1.45 }], klang: [[.8, 'hoch', .5], [1.3, 'stellen'], [1.5, 'ting', .7]] },
    { blick: [50, 40, .76], tut: [{ a: 'bleibt', feld: [16, 15], ding: 'sonne', g: 190, neu: true, ab: .3 }, { a: 'raus', p: [50, 48], ding: 'handy', von: [420, -520], g: 480, ab: 1.1 }], klang: [[.35, 'morgen', .7], [1.1, 'hoch', .6]] }
  ],
  68: [
    { blick: [18, 24, 1.05], tut: [{ a: 'bleibt', p: [-6, 4], ding: 'steckdose', g: 400, hinten: true }, { a: 'pfeil', p: [38, 2], von: [230, 90], ab: .5 }], neuR: [[4, -2], [16, 3], [12, 12], [9, 26], [-3, 22], [-2, 14], [6, 12]], klang: [[.75, 'wisch', .5], [1.15, 'klack']] },
    { blick: [80, 62, 1.1], tut: [{ a: 'rein', p: [92, 68], ding: 'kabel', von: [190, 90], g: 220, dreh: -1.05, bleibt: true, ohneLinie: true }], neuR: [[85, 43], [101, 41], [95, 60], [76, 98], [58, 101], [66, 85]], klang: [[.8, 'wisch', .5], [1.3, 'klack']] },
    { blick: [50, 50, .5], tut: [{ a: 'bleibt', feld: [18, 20], ding: 'handy', g: 250, neu: true, ab: .3 }, { a: 'bleibt', feld: [80, 20], ding: 'laptop', g: 310, neu: true, ab: .5 }, { a: 'bleibt', feld: [20, 80], ding: 'laptop', g: 310, neu: true, ab: .7 }, { a: 'bleibt', feld: [82, 78], ding: 'handy', g: 250, neu: true, ab: .9 }], klang: [[.35, 'plopp', .7], [.55, 'plopp', .7], [.75, 'plopp', .7], [.95, 'ting', .7]] }
  ],
  69: [
    { blick: [50, 60, .92], tut: [{ a: 'bleibt', p: [50, 84], ding: 'steckdose', g: 520, hinten: true }, { a: 'pfeil', p: [112, 78], von: [0, -230], ab: .5 }], klang: [[.75, 'wisch', .5], [1.15, 'klack']] },
    { blick: [46, 86, 1.7], tut: [{ a: 'druck', p: [50, 90], mal: 1 }, { a: 'leuchte', p: [28, 76], r: 70, ab: 1.2 }], neuR: [36, 87, 64, 93, 1], klang: tipp },
    { blick: [50, 46, .74], tut: [{ a: 'zitter', p: [50, 10], r: 170 }, { a: 'bleibt', feld: [82, 80], ding: 'laptop', g: 250, neu: true, ab: .5 }, { a: 'bleibt', feld: [16, 80], ding: 'handy', g: 210, neu: true, ab: .8 }], klang: [[.55, 'plopp'], [.85, 'plopp'], [1.2, 'ting', .6]] }
  ],
  71: [
    { blick: [44, 46, 1], stueck: [[0, { winkel: 24, um: [46, 98], pfeil: false }]], tut: [{ a: 'dreh', p: [46, 50], r: 190, w: 200, bogen: 140, dick: 34 }], klang: [[.7, 'wisch', .5], [1.2, 'klack']] },
    { blick: [82, 72, 1.5], tut: [{ a: 'pfeil', p: [80, 62], von: [0, -230], ab: .5 }], neuR: [[75, 43], [80, 42.5], [84.5, 75], [80, 78]], klang: [[.7, 'klack', .6], [1.2, 'klack']] },
    { blick: [62, 26, .8], tut: [{ a: 'rein', p: [60, 26], ding: 'laptop', von: [0, -330], g: 470, dreh: -.12, bleibt: true }], klang: [[.8, 'hoch', .5], [1.3, 'stellen']] }
  ],
  78: [
    { blick: [50, 50, .9], stueck: [[0, { winkel: -48, um: [50, 57.5], zurueck: true, ab: .8, lang: .7, pfeil: false }]], tut: [{ a: 'dreh', p: [50, 57], r: 230, w: -88, bogen: -52, dick: 34 }], klang: [[.8, 'wisch', .5], [1.45, 'klack']] },
    { blick: [50, 90, 1.7], tut: [{ a: 'bleibt', p: [50, 105.5], ding: 'platte', g: 560 }, { a: 'pfeil', p: [210, 92], von: [0, -240], ab: .5 }], neuR: [-10, 90, 110, 101], klang: [[.75, 'wisch', .5], [1.15, 'klack']] },
    { blick: [50, 60, 1.5], tut: [{ a: 'dreh', p: [50, 69], r: 170, flach: .45, dick: 34 }, { a: 'leuchte', p: [50, 45], r: 150, ab: 1 }], neuR: [0, 64, 100, 74], klang: [[.5, 'klack', .7], [1, 'schalter'], [1.55, 'klack', .7]] }
  ],
  80: [
    { blick: [40, 40, 1.15], tut: [{ a: 'fuell', r: [2, 41, 66, 61], ab: 1.25 }, { a: 'rein', p: [38, 41], ding: 'tropfen', von: [0, -300], g: 170 }], klang: [[.8, 'hoch', .5], [1.3, 'platsch', .6], [1.4, 'blubb', .6]] },
    { blick: [66, 84, 1.25], tut: [{ a: 'rein', p: [118, 90], ding: 'kabel', von: [230, 0], g: 220, dreh: -Math.PI / 2, bleibt: true, ohneLinie: true }], klang: [[.8, 'wisch', .5], [1.3, 'klack']] },
    { blick: [30, 56, 1.1], tut: [{ a: 'druck', p: [24, 77], mal: 2 }, { a: 'wind', p: [0, 24], w: 180, ab: 1.2 }], neuR: [7, 66, 40, 83, 1], klang: [[1.02, 'klick'], [1.2, 'wind', .7], [1.77, 'klick']] }
  ],
  81: [
    { blick: [48, 44, .82], stueck: [[1, { winkel: 82, um: [58, 34], lang: .8, pfeil: false }]], tut: [{ a: 'dreh', p: [58, 36], r: 330, w: 165, bogen: -60, dick: 34 }], klang: [[.75, 'wisch', .6], [1.45, 'klack']] },
    { blick: [48, 62, 1.35], tut: [{ a: 'bleibt', feld: [18, 82], ding: 'sonne', g: 210, neu: true, ab: .4 }, { a: 'bleibt', feld: [84, 82], ding: 'flocke', g: 200, neu: true, ab: .7 }, { a: 'druck', p: [46, 68], von: -1, mal: 2 }], neuR: [42, 62, 53, 77], klang: [[.45, 'plopp', .7], [.75, 'plopp', .7], [1.02, 'klick'], [1.77, 'klick']] },
    { blick: [30, 44, .74], stueck: [[1, { winkel: 82, um: [58, 34], zurueck: true, ab: 1.7, lang: .7, pfeil: false }]], tut: [{ a: 'wind', p: [0, 18], w: 180, ab: .3 }], klang: [[.3, 'wind', .8], [1.75, 'wisch', .5], [2.35, 'klack']] }
  ],
  83: [
    { blick: [50, 14, 1.1], stueck: [[0, { zurueck: true, weite: 170 }]], klang: [[.7, 'klack', .6], [.85, 'hoch', .6]] },
    { blick: [50, 16, 1], tut: [{ a: 'leuchte', p: [50, 9], r: 330, flach: .62, ab: .5 }, { a: 'bleibt', feld: [80, 78], zeichen: 'palette', g: 240, neu: true, ab: .8 }], neuR: [4, -1, 96, 19], klang: [[.5, 'schalter'], [.85, 'schimmer', .6]] },
    { blick: [122, 50, .84], tut: [{ a: 'rein', feld: [62, 74], zeichen: 'sofa', von: [560, 0], g: 440, bleibt: true, ohneLinie: true }], klang: [[.8, 'wisch', .5], [1.3, 'stellen', .7]] }
  ],
  86: [
    { blick: [50, 40, 1.05], stueck: [[0, { ab: 1.5, weite: 170, pfeil: false }]], tut: [{ a: 'rein', p: [50, 45], ding: 'kapsel', von: [-330, -20], g: 180, bleibt: true }], klang: [[.8, 'wisch', .5], [1.3, 'klack', .8], [1.95, 'klack']] },
    { blick: [50, 20, 1.05], tut: [{ a: 'fuell', r: [27, 8, 73, 40], ab: 1.25 }, { a: 'rein', p: [50, 2], ding: 'tropfen', von: [0, -190], g: 180 }], klang: [[.8, 'hoch', .5], [1.3, 'platsch', .6], [1.4, 'blubb', .6]] },
    { blick: [50, 46, .8], tut: [{ a: 'strahl', p: [50, 58], nach: [0, 150], dick: 16, ab: 1.2, farbe: 'neu' }, { a: 'bleibt', p: [52, 85], ding: 'tasse', g: 170 }, { a: 'flach', p: [50, 1], s: 21 }], klang: [[.75, 'druecken', .7], [1.2, 'giessen', .8]] }
  ],
  87: [
    { blick: [50, 92, .62], tut: [{ a: 'bleibt', p: [50, 160], ding: 'flasche', g: 560, neu: true, ab: .3 }], klang: [[.35, 'stellen']] },
    { blick: [50, 78, .7], tut: [{ a: 'bleibt', p: [50, 138], ding: 'flasche', g: 560, hinten: true }, { a: 'pfeil', p: [112, 50], von: [0, -250], ab: .5 }], klang: [[.75, 'hoch', .4], [1.15, 'klack']] },
    { blick: [50, 30, .86], tut: [{ a: 'druck', p: [50, 1], mal: 2 }, { a: 'leuchte', p: [50, 74], r: 330, flach: .4, ab: 1.15 }], neuR: [30, -2, 70, 8], klang: [[1.02, 'klick'], [1.77, 'klick']] }
  ],
  91: [
    { blick: [50, 34, .8], tut: [{ a: 'rein', p: [50, 8], ding: 'tropfen', von: [0, -260], g: 190, mal: 2 }], klang: [[.8, 'hoch', .5], [1.3, 'platsch', .6], [1.8, 'blubb', .6]] },
    { blick: [50, 30, .84], tut: [{ a: 'rein', p: [50, 6], ding: 'brille', von: [0, -250], g: 420, bleibt: true }], klang: [[.8, 'hoch', .5], [1.3, 'platsch', .6]] },
    { blick: [48, 66, 1.1], tut: [{ a: 'druck', p: [39, 75], mal: 2 }, { a: 'uhr', feld: [17, 21] }], neuR: [34, 70, 44, 80, 1], klang: [[1.02, 'klick'], [1.2, 'ticken', .5], [1.77, 'klick']] }
  ],
  93: [
    { blick: [70, 62, 1.05], stueck: [1], klang: [[.75, 'hoch', .4], [1.15, 'klack']] },
    { blick: [62, 66, .86], tut: [{ a: 'strahl', p: [65, 58], nach: [-240, 330], fall: 0, dick: 26, ab: .7, farbe: 'neu' }, { a: 'bleibt', feld: [26, 88], ding: 'eimer', g: 300 }], neuR: [60, 40, 70, 58], klang: [[.7, 'wisch', .5], [1.1, 'platsch', .6], [1.4, 'blubb', .6]] },
    { blick: [22, 22, 1.1], tut: [{ a: 'dreh', p: [5, 8], r: 150, dick: 34 }, { a: 'spray', p: [0, 7], w: 186, lang: 300, ab: 1.4 }], neuR: [-1, -1, 9.5, 17], klang: [[.5, 'klack', .7], [1.4, 'dampf', .7]] }
  ],
  95: [
    { blick: [46, 82, 1.1], stueck: [1], klang: [[.75, 'hoch', .4], [1.15, 'stellen']] },
    { blick: [34, 48, .92], tut: [{ a: 'dreh', p: [12, 45], r: 200, w: -60, bogen: 130, dick: 34 }, { a: 'dreh', p: [50, 13], r: 150, w: 180, bogen: 130, dick: 30 }], neuR: [2, 38, 20, 53, 1], klang: [[.5, 'wisch', .5], [1.55, 'wisch', .5]] },
    { blick: [72, 18, 1.3], tut: [{ a: 'leuchte', p: [81, 11], r: 250, flach: .8, ab: .5 }, { a: 'lupe', p: [81, 11], r: 190 }], neuR: [60, 0, 101, 22, 1], klang: [[.5, 'schalter'], [.7, 'plopp']] }
  ],
  96: [
    { blick: [78, 78, 1.05], tut: [{ a: 'rein', p: [92, 92], ding: 'kabel', von: [150, 160], g: 230, dreh: -.72, bleibt: true, ohneLinie: true }], neuR: [[50, 89], [60, 91], [92, 78], [99, 67], [101, 73], [97, 84], [62, 101], [53, 101]], klang: [[.8, 'wisch', .5], [1.3, 'klack']] },
    { blick: [48, 76, 1.35], tut: [{ a: 'lupe', p: [47, 85], r: 175 }], neuR: [41, 78, 54, 92, 1], klang: [[.5, 'plopp'], [1, 'ting', .6]] },
    { blick: [38, 58, .7], tut: [{ a: 'bleibt', feld: [84, 24], ding: 'handy', g: 330, neu: true, ab: .4 }, { a: 'leuchte', feld: [84, 24], r: 190, ab: 1 }], klang: [[.45, 'plopp'], [1.05, 'ting', .7]] }
  ],
  97: [
    { blick: [50, 78, .7], tut: [{ a: 'bleibt', feld: [50, 80], zeichen: 'handbag', g: 330 }, { a: 'pfeil', p: [112, 26], von: [0, 250], ab: .5 }], klang: [[.7, 'hoch', .6], [1.2, 'plopp', .7]] },
    { blick: [54, 2, .86], tut: [{ a: 'rein', p: [57, -36], ding: 'handy', von: [0, -190], g: 430, bleibt: true, ohneLinie: true }], neuR: [47, 15, 63, 36, 1], klang: [[.8, 'wisch', .5], [1.3, 'klack']] },
    { blick: [54, 12, .74], stueck: [[1, { ab: .6 }]], tut: [{ a: 'bleibt', p: [57, -34], ding: 'handy', g: 400 }, { a: 'leuchte', p: [57, -34], r: 230, ab: 1.3 }], klang: [[1.05, 'klack'], [1.35, 'ting', .7]] }
  ],
  99: [
    { blick: [50, 16, 1.25], stueck: [0], klang: [[.75, 'hoch', .4], [1.15, 'klack']] },
    { blick: [50, 52, 1.2], tut: [{ a: 'bleibt', feld: [14, 28], ding: 'tropfen', g: 200, neu: true, ab: .4 }, { a: 'bleibt', feld: [14, 62], ding: 'sonne', g: 220, neu: true, ab: .7 }, { a: 'druck', p: [57, 60.5], mal: 1 }, { a: 'zitter', p: [50, 26], r: 190 }], neuR: [46, 56, 68, 65, 1], klang: [[.42, 'platsch', .5], [1.02, 'klick'], [1.2, 'surren', .7]] },
    { blick: [50, 3, 1.35], tut: [{ a: 'strahl', feld: [50, 21], nach: [0, 200], dick: 46, ab: .6 }, { a: 'bleibt', feld: [36.5, 14.5], ding: 'hahn', g: 340, neu: true }], klang: [[.6, 'giessen', .8], [1.6, 'platsch', .5]] }
  ],
  100: [
    { blick: [70, 74, 1.1], tut: [{ a: 'strahl', p: [77, 86], nach: [230, -520], fall: 0, dick: 18, ab: .6, farbe: 'neu' }], neuR: [70, 81, 84, 91, 1], klang: [[.6, 'wisch', .5], [1, 'klack']] },
    { blick: [50, 50, .62], tut: [{ a: 'bleibt', feld: [50, 50], ding: 'fenster', g: 860, hinten: true }, { a: 'pfeil', p: [122, 50], von: [220, 0], ab: .5 }], klang: [[.7, 'wisch', .5], [1.2, 'stellen', .7]] },
    { blick: [66, 62, 1.15], tut: [{ a: 'druck', p: [74, 76], mal: 1 }, { a: 'leuchte', p: [52, 15], r: 120, ab: 1.2 }], neuR: [68, 71, 81, 81, 1], klang: [[1.02, 'klick'], [1.2, 'surren', .7]] }
  ],
  101: [
    { blick: [32, 30, .92], tut: [{ a: 'fuell', r: [8, 10, 43, 47], ab: 1.25 }, { a: 'rein', p: [26, 1], ding: 'tropfen', von: [0, -210], g: 180 }], klang: [[.8, 'hoch', .5], [1.3, 'platsch', .6], [1.4, 'blubb', .6]] },
    { blick: [22, 58, 1.1], tut: [{ a: 'spray', p: [2, 70], w: 176, lang: 260, ab: .6 }], neuR: [[-1, 49], [14, 48], [22, 54], [29, 56], [30, 70], [22, 73], [10, 81], [-1, 80]], klang: [[.6, 'dampf', .8]] },
    { blick: [28, 60, .95], tut: [{ a: 'rein', p: [4, 74], ding: 'tropfen', von: [-150, 170], g: 120, mal: 3, streu: 40, ohneLinie: true }, { a: 'bleibt', feld: [14, 88], ding: 'fleck', g: 230, neu: true }], neuR: [[-1, 49], [14, 48], [22, 54], [29, 56], [30, 70], [22, 73], [10, 81], [-1, 80]], klang: [[.5, 'surren', .8], [1.3, 'blubb', .6], [1.8, 'blubb', .6]] }
  ],
  103: [
    { blick: [150, 50, .8], tut: [{ a: 'bleibt', feld: [48, 34], ding: 'handy', g: 470 }, { a: 'rein', feld: [48, 72.5], ding: 'empfaenger', von: [0, 150], g: 190, bleibt: true, ohneLinie: true }], klang: [[.8, 'wisch', .5], [1.3, 'klack']] },
    { blick: [50, 50, .62], tut: [{ a: 'bleibt', feld: [50, 56], ding: 'hemd', g: 820, hinten: true }, { a: 'pfeil', p: [160, 50], von: [230, 0], ab: .5 }], neuR: [-3, 57, 103, 78], klang: [[.7, 'wisch', .5], [1.2, 'klack']] },
    { blick: [50, 40, .94], tut: [{ a: 'zitter', p: [50, 19], r: 210 }, { a: 'leuchte', p: [50, 54], r: 60, ab: .7 }], neuR: [-3, -1, 103, 40], klang: [[.7, 'pieps', .8]] }
  ],
  105: [
    { blick: [50, 40, .92], tut: [{ a: 'bleibt', feld: [84, 13], ding: 'mond', g: 170, neu: true, ab: .3 }, { a: 'pfeil', p: [50, 16], von: [0, -230], ab: .6 }], klang: [[.35, 'plopp', .7], [.8, 'wisch', .6]] },
    { blick: [76, 30, 1.2], stueck: [1], klang: [[.75, 'wisch', .5], [1.15, 'klack']] },
    { blick: [50, 46, .92], tut: [{ a: 'bleibt', feld: [16, 13], ding: 'sonne', g: 190, neu: true, ab: .3 }, { a: 'pfeil', p: [94, -34], von: [-230, 170], ab: .6 }], klang: [[.35, 'morgen', .7], [.8, 'wisch', .7]] }
  ],
  106: [
    { blick: [74, 60, 1.2], tut: [{ a: 'lupe', p: [78, 68], r: 200 }], neuR: [52, 40, 101, 101], klang: [[.5, 'plopp']] },
    { blick: [66, 56, .84], stueck: [[0, { zurueck: true, weite: 170 }]], klang: [[.7, 'wisch', .6], [1.2, 'plopp', .7]] },
    { blick: [20, 20, .62], tut: [{ a: 'bleibt', feld: [28, 34], zeichen: 'person-arms-up', g: 400, neu: true, ab: .3, wackelt: .06 }], klang: [[.35, 'plopp'], [.9, 'hoch', .6], [1.5, 'hoch', .6]] }
  ],
  107: [
    { blick: [50, 50, .62], tut: [[14, 16], [86, 18], [14, 84], [86, 84]].map((feld, n) => ({ a: 'bleibt', feld, ding: 'holz', g: 190, dreh: [.3, -.4, .9, -.2][n], neu: n % 2 === 0, ab: .3 + n * .2 })), klang: [[.3, 'klack', .6], [.5, 'klack', .6], [.7, 'klack', .6], [.9, 'klack', .6]] },
    { blick: [50, 28, .94], stueck: [[0, { ab: .5 }], [1, { ab: 1, pfeil: false }]], klang: [[.9, 'klack'], [1.4, 'klack']] },
    { blick: [52, 48, .88], tut: [{ a: 'dreh', p: [52, 43], r: 250, dick: 34 }], neuR: [34, 22, 75, 69, 1], klang: [[.5, 'ticken', .8], [1.5, 'gloeckchen', .5]] }
  ],
  108: [
    { blick: [50, 50, .92], tut: [[16, 16], [50, 13], [84, 18], [18, 84], [52, 88], [84, 82]].map((feld, n) => ({ a: 'bleibt', feld, ding: 'holz', g: 180, dreh: [.3, -.4, .9, -.2, .5, -.7][n], neu: n % 2 === 0, ab: .3 + n * .15 })), klang: [[.3, 'klack', .6], [.45, 'klack', .6], [.6, 'klack', .6], [.75, 'klack', .6], [.9, 'klack', .6]] },
    { blick: [34, 30, 1.25], stueck: [[0, { ab: .5 }], [2, { ab: 1, pfeil: false }]], klang: [[.9, 'klack'], [1.4, 'klack']] },
    { blick: [48, -10, .92], tut: [{ a: 'dampf', p: [18, 0], w: 285, lang: 300, ab: .3 }, { a: 'pfeil', p: [36, -60], von: [260, 0], ab: .6 }], klang: [[.3, 'dampf'], [.9, 'dampf', .8], [1.5, 'dampf', .8]] }
  ],
  111: [
    { blick: [36, 66, 1.15], stueck: [0], klang: [[.75, 'hoch', .4], [1.15, 'klack']] },
    { blick: [36, 78, 1.05], tut: [{ a: 'rein', p: [32, 98], ding: 'tropfen', von: [-190, 150], g: 150, mal: 2, streu: 20 }], neuR: [9, 83, 54, 102], klang: [[1.3, 'platsch', .6], [1.8, 'platsch', .6]] },
    { blick: [42, 60, .92], tut: [{ a: 'dreh', p: [32, 100], r: 250, flach: .28, dick: 34 }, { a: 'zitter', p: [32, 70], r: 230 }], neuR: [9, 83, 54, 102], klang: [[.7, 'surren']] }
  ],
  112: [
    { blick: [50, 10, 1.1], tut: [{ a: 'rein', p: [50, 0], ding: 'scheibe', von: [0, -200], g: 360, bleibt: true }], klang: [[.8, 'hoch', .5], [1.3, 'klack']] },
    { blick: [50, 34, .8], tut: [{ a: 'raus', p: [50, -1], ding: 'scheibe', von: [-330, -260], g: 270, ab: 1.05, neu: true }, { a: 'druck', p: [52, 55], mal: 1 }], neuR: [38, 51, 64, 60, 1], klang: [[1.02, 'klick'], [1.1, 'whoosh', .8]] },
    { blick: [130, 40, .6], tut: [{ a: 'raus', feld: [66, 22], ding: 'scheibe', von: [-420, 90], g: 240, ab: .5, neu: true }, { a: 'rein', feld: [34, 66], zeichen: 'katze', von: [480, 30], g: 420, bleibt: true, ohneLinie: true }], klang: [[.5, 'whoosh', .6], [.9, 'wisch', .7]] }
  ],
  114: [
    { blick: [50, 52, .78], tut: [{ a: 'pfeil', p: [118, 74], von: [0, -260], ab: .5 }], klang: [[.75, 'wisch', .5], [1.2, 'stellen']] },
    { blick: [20, 70, .92], tut: [{ a: 'bleibt', feld: [18, 78], ding: 'steckdose', g: 300 }, { a: 'rein', feld: [18, 78], ding: 'stecker', von: [0, 330], g: 210, bleibt: true, ohneLinie: true }], klang: [[.8, 'wisch', .5], [1.3, 'klack']] },
    { blick: [50, 50, .7], tut: [{ a: 'bleibt', feld: [15, 24], zeichen: 'music-note-beamed', g: 220, neu: true, ab: .3, wackelt: .15 }, { a: 'bleibt', feld: [85, 70], zeichen: 'music-note-beamed', g: 200, neu: true, ab: .6, wackelt: -.15 }, { a: 'leuchte', p: [66, 40], r: 330, ab: .9 }], neuR: [34, 14, 60, 88], klang: [[.35, 'plopp'], [.65, 'plopp'], [.95, 'schalter']] }
  ],
  115: [
    { blick: [42, 56, 1], tut: [{ a: 'rein', p: [42, 47], ding: 'perlen', von: [0, -280], g: 160, mal: 3, streu: 40 }], neuR: [[18, 66], [19, 58], [30, 50], [40, 47], [52, 50], [64, 57], [66, 70], [68, 89], [50, 91], [30, 90], [29, 74]], klang: [[.8, 'hoch', .5], [1.3, 'plopp', .7], [1.8, 'plopp', .7], [2.3, 'plopp', .7]] },
    { blick: [42, 58, 1.05], tut: [{ a: 'dampf', p: [42, 46], w: 270, lang: 280, ab: .4 }, { a: 'dreh', p: [41, 76], r: 130, dick: 30 }], neuR: [33, 67, 49, 86, 1], klang: [[.5, 'klack', .7], [1, 'blubb', .6], [1.6, 'blubb', .6]] },
    { blick: [74, 80, 1.05], stueck: [[2, { zurueck: true, weite: 150 }]], klang: [[.7, 'hoch', .5], [1.2, 'wisch', .6]] }
  ],
  116: [
    { blick: [50, 50, .84], tut: [{ a: 'pfeil', p: [-2, 82], von: [210, 110], ab: .5 }, { a: 'pfeil', p: [102, 12], von: [-210, -100], ab: .7 }], klang: [[.6, 'wisch', .6], [.8, 'klack', .7]] },
    { blick: [50, 50, .68], tut: [{ a: 'bleibt', feld: [50, 50], ding: 'schrank', g: 860, hinten: true }, { a: 'pfeil', p: [50, 100], von: [0, 230], ab: .5 }], klang: [[.7, 'wisch', .5], [1.2, 'stellen']] },
    { blick: [44, 38, .92], tut: [{ a: 'rein', p: [40, 30], ding: 'glas', von: [0, -270], g: 200, mal: 2, streu: 70, bleibt: true }, { a: 'pfeil', p: [12, 112], von: [170, -110], ab: 1.7 }], klang: [[.8, 'hoch', .5], [1.3, 'stellen', .8], [1.8, 'stellen', .8], [1.95, 'wisch', .6]] }
  ],
  117: [
    { blick: [50, 50, .84], tut: [{ a: 'bleibt', feld: [50, 50], ding: 'ecke', g: 900, hinten: true }, { a: 'pfeil', p: [190, 50], von: [240, 0], ab: .5 }], klang: [[.7, 'wisch', .5], [1.2, 'stellen']] },
    { blick: [50, 57, 1.5], tut: [{ a: 'dreh', p: [50, 53.5], r: 190, flach: .35, dick: 34 }], neuR: [40, 50, 60, 57], klang: [[.5, 'klack', .7], [1.55, 'klack', .7]] },
    { blick: [50, 42, 1.25], tut: [{ a: 'rein', p: [24, 39], ding: 'flasche', von: [-190, -210], g: 190, bleibt: true, ohneLinie: true }, { a: 'pfeil', p: [150, 44], von: [230, 0], ab: .8 }], klang: [[.8, 'hoch', .5], [1.3, 'stellen']] }
  ],
  118: [
    { blick: [50, 76, .92], stueck: [[0, { weg: true }]], tut: [{ a: 'pfeil', p: [9, 70], von: [0, -240], ab: .5 }, { a: 'pfeil', p: [92, 62], von: [0, -240], ab: .7 }], neuR: [-1, 66, 101, 101], klang: [[.7, 'klack'], [.95, 'klack', .8]] },
    { blick: [50, 78, .8], stueck: [[0, { weg: true }]], tut: [{ a: 'pfeil', p: [128, 80], von: [-210, 0], ab: .5 }, { a: 'pfeil', p: [-28, 88], von: [210, 0], ab: .5 }], klang: [[.6, 'wisch', .7], [1.1, 'klack']] },
    { blick: [50, 36, .84], stueck: [[0, { weite: 260 }]], klang: [[.75, 'hoch', .5], [1.2, 'stellen']] }
  ],
  119: [
    { blick: [50, 46, .84], tut: [{ a: 'lupe', p: [50, 50], r: 240 }], neuR: [-1, 22, 101, 101], klang: [[.5, 'plopp']] },
    { blick: [50, 12, 1.05], tut: [{ a: 'rein', p: [50, -6], ding: 'futter', von: [0, -200], g: 330, bleibt: true }], neuR: [40, -1, 60, 22], klang: [[.8, 'wisch', .5], [1.3, 'klack']] },
    { blick: [50, 46, .76], tut: [{ a: 'dreh', p: [50, 34], r: 340, flach: .26, dick: 36 }, { a: 'zitter', p: [50, 62], r: 330 }], klang: [[.6, 'surren'], [1.4, 'platsch', .5]] }
  ],
  120: [
    { blick: [66, 34, .82], tut: [{ a: 'druck', p: [76, 75], mal: 1 }, { a: 'uhr', feld: [22, 15], r: 100, text: '5 Minuten' }], neuR: [70, 69, 83, 81, 1], klang: [[1.02, 'schalter'], [1.2, 'ticken', .6]] },
    { blick: [50, 28, .98], tut: [{ a: 'rein', p: [50, 24], ding: 'zucker', von: [0, -270], g: 140, mal: 2, streu: 20 }], neuR: [40, 22, 60, 31, 1], klang: [[.8, 'hoch', .5], [1.3, 'plopp', .7], [1.8, 'plopp', .7]] },
    { blick: [44, 44, .8], tut: [{ a: 'rein', p: [62, 6], ding: 'watte', von: [120, -190], g: 430, dreh: .3, bleibt: true, ohneLinie: true }, { a: 'dreh', p: [50, 24], r: 300, flach: .34, dick: 34 }], klang: [[.6, 'surren', .7], [1.4, 'schimmer', .6]] }
  ]
};

module.exports = { SCHRITTE };
