// Paket-Rätsel: drei Pakete fahren durch den Scanner. Für Wasserkocher, Ölflasche und Flugscheiben-Werfer gibt es nach Fotos vermessene
// Körper (Marketing/cgi/spot/lib/roentgen_teile.js), alle anderen Röntgenbilder entstehen aus Umriss und Tiefe des Fotos (leinwand/relief.js).
// In BAUPLAN steht nur, was die Beschreibung nennt oder das Foto zeigt: Akku, Motor, Kabel, Stecker, Glas. Deko vom Foto (Geschirr,
// Flaschen, Bildschirm) liegt nicht im Paket: Der Scanner sieht sie nicht, und ein Schild sagt es dazu.

const { freisteller, textBreite, flach, schlagVon, aufSchlag, PROFIL } = require('./hilfen.js');
const { zweizeiler } = require('./regie.js');
const { auswahl, KANN } = require('./sets.js');

/** Maße in Hundertsteln: Orte vom Freisteller, Längen von seiner langen Seite. w = Drehung in Grad, 'z' = zeigt zum Betrachter. */
const BAUPLAN = {
  56: { teile: [['tank', 47, 62, 40, 42], ['ring', 47, 81, 14, 3.6, 1.2], ['kabel', [[46, 40], [36, 36], [22, 38], [6, 39]], .9, { blank: true }], ['platine', 64, 90, 16, 5, { z: 8 }], ['feder', 82, 27, 7, 1.5, 6, 2.4, { w: 80 }], ['kabel', [[70, 88], [84, 80], [86, 84]], .5], ['schraube', 30, 90, .8, { w: 'z' }], ['schraube', 60, 97, .8, { w: 'z' }]] },
  57: { dick: 1, teile: [['akku', 50, 70, 17, 2.1, { w: 90 }], ['akku', 50, 89, 17, 2.1, { w: 90 }], ['motor', 50, 47, 7, 1.8, { w: -90 }], ['stab', 50, 26, 32, .32, { w: 90 }], ['platine', 50, 56, 2.6, 8, { z: 1 }]] },
  58: { teile: [['kugel', 15, 19, 13.5, 'k', .35], ['stab', 42, 20, 26, 1.7], ['motor', 80, 23, 16, 8.5, { w: 'z' }], ['ring', 80, 23, 6, 6, 1.1, { z: 4 }], ['akku', 68, 70, 28, 4.6, { w: -90 }], ['akku', 81, 70, 28, 4.6, { w: -90 }], ['platine', 78, 12, 26, 4, { z: 7 }], ['kabel', [[74, 50], [70, 42], [74, 32]], .5], ['schraube', 92, 36, .7, { w: 'z' }], ['schraube', 56, 12, .7, { w: 'z' }]] },
  59: { stoff: 'g', dick: .16, teile: [['ring', 17, 47, 7.6, 4.2, .7], ['ring', 17, 47, 3.6, 2, .9], ['ring', 45, 73, 8.6, 5, .7], ['ring', 45, 73, 4, 2.4, .9], ['ring', 56, 8, 6.6, 3, .7], ['ring', 56, 8, 3, 1.4, .8], ['ring', 82, 28, 7, 3.8, .7], ['ring', 82, 28, 3.2, 1.8, .9], ['platine', 31, 21, 13, 6, { w: -22 }], ['kabel', [[17, 47], [30, 24], [56, 8]], .3], ['kabel', [[45, 73], [36, 30], [82, 28]], .3]] },
  60: { zonen: [[0, 0, 100, 13, 'm', 2.2], [0, 13, 100, 22, 'k', 1], [0, 22, 100, 100, 'm', .5]], dick: 1, teile: [['stab', 50, 17, 13, .7, { w: 90 }], ['motor', 50, 33, 15, 3.6, { w: -90 }], ['akku', 50, 62, 27, 3.4, { w: 90 }], ['platine', 50, 87, 7, 15, { z: 2 }]] },
  61: { teile: [['platine', 17, 50, 21, 23], ['stecker', 38, 43, 11, 6], ['platine', 82, 52, 20, 24], ['stecker', 66, 62, 24, 8, { w: 8 }], ['schraube', 8, 85, .6, { w: 'z' }], ['schraube', 27, 85, .6, { w: 'z' }]] },
  62: { dick: .5, teile: [['spule', 57, 24, 14, 14, 8, .5], ['platine', 51, 65, 28, 34, { w: 4 }], ['motor', 26, 50, 9, 2.6, { w: -80 }], ['schraube', 33, 41, .7, { w: 'z' }], ['schraube', 70, 64, .7, { w: 'z' }], ['schraube', 26, 64, .7, { w: 'z' }], ['schraube', 64, 40, .7, { w: 'z' }]] },
  63: { teile: [['motor', 50, 78, 17, 6.5, { w: 90 }], ['rohr', 70, 74, 19, 5, 'm', 1, { w: 90 }], ['akku', 38, 52, 25, 3.7, { w: 90 }], ['akku', 49, 52, 25, 3.7, { w: 90 }], ['platine', 62, 26, 28, 20, { z: 6 }], ['kabel', [[12, 18], [22, 26], [30, 30]], 1, { blank: true }], ['kabel', [[20, 79], [54, 74], [86, 60], [95, 47], [88, 41]], 1, { blank: true }], ['stab', 7, 10, 15, 2, { w: 82 }]] },
  65: { dick: .12, teile: [['spule', 50, 50, 26, 26, 11, .5], ['platine', 50, 50, 20, 13], ['ring', 50, 50, 47, 47, .5], ['stecker', 50, 95, 4, 9, { w: 90 }], ['schraube', 24, 24, .7, { w: 'z' }], ['schraube', 76, 24, .7, { w: 'z' }], ['schraube', 24, 76, .7, { w: 'z' }], ['schraube', 76, 76, .7, { w: 'z' }]] },
  68: { teile: [['stab', 12, 10, 26, 1.3, { w: 40 }], ['stab', 6, 25, 26, 1.3, { w: 40 }], ['platine', 47, 48, 46, 30, { w: 40 }], ['spule', 38, 40, 7, 7, 5, .5], ['block', 52, 62, 10, 8, 'm', .7, { w: 40 }], ['stecker', 86, 51, 6, 2.6, { w: -18 }], ['stecker', 83, 57, 8, 4, { w: -18 }], ['stecker', 80, 64, 6, 2.6, { w: -18 }], ['stecker', 77.5, 70.5, 8, 4, { w: -18 }], ['stecker', 74.5, 77, 6, 2.6, { w: -18 }], ['stecker', 71.5, 83, 8, 4, { w: -18 }], ['stecker', 69, 89, 6, 2.6, { w: -18 }]] },
  69: { teile: [['stab', 38, 24, 38, .45, { w: 90 }], ['stab', 60, 24, 38, .45, { w: 90 }], ['stab', 4, 42, 38, .45, { w: 90 }], ['stab', 94, 42, 38, .45, { w: 90 }], ['platine', 49, 74, 21, 30], ['kabel', [[38, 46], [38, 56], [44, 62]], .4], ['kabel', [[60, 46], [60, 56], [54, 62]], .4], ['kabel', [[6, 63], [24, 64], [34, 68]], .4], ['kabel', [[92, 63], [74, 64], [64, 68]], .4], ['stab', 40, 90, 14, 1.1, { w: 'z', z: -6 }], ['stab', 60, 90, 14, 1.1, { w: 'z', z: -6 }], ['spule', 50, 93, 3.4, 3.4, 5, .4]] },
  71: { stoff: 'm', dick: .1, voll: true, teile: [['schraube', 45, 50, 1.1, { w: 'z' }], ['schraube', 17, 64, 1, { w: 'z' }], ['schraube', 55, 80, 1, { w: 'z' }], ['schraube', 78, 34, 1, { w: 'z' }], ['schraube', 35, 30, 1, { w: 'z' }]] },
  76: { teile: [['block', 56, 72, 46, 1.4, 'm', 1.2, 30, { w: -65 }], ['block', 40, 62, 16, .8, 'm', 1.2, 30, { w: 24 }], ['stab', 68, 56, 12, 1.4, { w: 'z' }], ['schraube', 46, 40, 1, { w: 'z' }], ['schraube', 40, 90, 1, { w: 'z' }], ['schraube', 88, 80, 1, { w: 'z' }], ['feder', 62, 34, 10, 1.6, 7, 2.4, { w: -70 }]] },
  77: { dick: .25, zonen: [[0, 0, 100, 100, 'm', .5]], teile: [['block', 56, 50, 34, 5, 'm', 1, { w: 28 }], ['platine', 32, 74, 26, 9, { w: 28 }], ['schraube', 42, 44, 1, { w: 'z' }], ['schraube', 70, 57, 1, { w: 'z' }], ['schraube', 80, 14, .9, { w: 'z' }], ['schraube', 20, 52, .9, { w: 'z' }], ['kabel', [[48, 52], [40, 62], [36, 70]], .4]] },
  78: { dick: 1, teile: [['block', 60, 27, 46, 1.6, 'm', .7, { w: 90 }], ['akku', 63, 77, 20, 2.6, { w: 90 }], ['platine', 62, 63, 4, 7, { z: 1 }], ['scheibe', 63, 97, 2.6, 1.3, 18, 'm', 1.6], ['kabel', [[60, 52], [56, 58], [60, 62]], .3]] },
  80: { teile: [['motor', 60, 80, 11, 7, { w: 90 }], ['ring', 60, 71, 12, 3.4, 1], ['ring', 60, 71, 7, 2, .8], ['platine', 22, 76, 13, 15], ['tank', 34, 52, 22, 17], ['kabel', [[30, 80], [44, 90], [58, 88]], .4], ['kabel', [[66, 30], [80, 50], [70, 70]], .4], ['schraube', 20, 95, .8, { w: 'z' }], ['schraube', 80, 95, .8, { w: 'z' }]] },
  81: { teile: [['feder', 37, 18, 26, 7.5, 9, 3], ['ring', 11, 19, 5, 9.6, .8], ['ring', 11, 19, 3, 5.6, .7], ['motor', 76, 17, 15, 7, { w: 180 }], ['kabel', [[74, 28], [62, 42], [55, 56], [57, 78], [56, 99]], .8], ['block', 49, 68, 9, 3, 'm', .5, { w: 90 }], ['schraube', 62, 43, 1.3, { w: 'z' }]] },
  83: { zonen: [[0, 0, 100, 19, 'k', 1], [0, 19, 100, 100, 'k', 1]], teile: [['motor', 50, 21, 5, 3, { w: 90 }], ['platine', 50, 23, 28, 3], ['rohr', 47, 58, 62, 1.7, 'm', .8, { w: 90 }], ['scheibe', 47, 94, 17, 4.6, 8, 'm', .8], ['kabel', [[47, 26], [47, 60], [46, 90], [60, 95]], .4], ['linse', 34, 11, 3, 3], ['linse', 50, 11, 3, 3], ['linse', 66, 11, 3, 3]] },
  84: { teile: [['motor', 40, 46, 9, 2.8, { w: 90 }], ['akku', 66, 47, 14, 2.3, { w: 90 }], ['tank', 50, 80, 13, 34], ['kabel', [[44, 96], [40, 70], [44, 38], [36, 20], [36, 4]], .5, { blank: true }], ['platine', 24, 46, 2, 15, { z: 4 }], ['feder', 40, 36, 5, 1.1, 5, 2, { w: 90 }]] },
  86: { teile: [['rohr', 50, 22, 36, 9.4, 'k', 1.2, { w: 90 }], ['scheibe', 50, 40, 9, 2.4, 22, 'd', 1.2], ['ring', 50, 41, 9, 1.6, .8, 'k', 3], ['ring', 50, 48, 8, 2.4, 1.2, 'd', 1.5], ['scheibe', 50, 89, 16, 3, 5, 'd', 1.4]] },
  87: { stoff: 'm', dick: .9, zonen: [[0, 0, 100, 66, 'm', .45], [0, 66, 100, 76, 'd', 2], [0, 76, 100, 100, 'k', 1]], teile: [['akku', 50, 34, 30, 4.4, { w: 90 }], ['platine', 50, 14, 22, 5], ['scheibe', 50, 8, 12, 4, 6, 'm', .8], ['stab', 50, 78, 34, .9, { w: 90 }], ['spule', 50, 58, 6, 2, 4, .5], ['kabel', [[50, 18], [57, 30], [54, 50]], .5]] },
  90: { dick: 1, teile: [['akku', 50, 70, 21, 2, { w: 90 }], ['motor', 50, 47, 9, 1.8, { w: -90 }], ['stab', 50, 25, 34, .32, { w: 90 }], ['platine', 50, 56, 2.6, 8, { z: 1 }], ['spule', 50, 93, 1.8, 1.8, 4, .4]] },
  91: { stoff: 'm', dick: .7, zonen: [[0, 0, 100, 90, 'm', .4], [0, 90, 100, 100, 'd', 1.4]], teile: [['tank', 50, 34, 68, 40, 'm', .5], ['scheibe', 34, 63, 8, 2.6, 26, 'm', .7], ['scheibe', 64, 63, 8, 2.6, 26, 'm', .7], ['platine', 50, 73, 42, 18], ['kabel', [[34, 66], [40, 78], [50, 80]], .5], ['kabel', [[64, 66], [58, 76], [52, 78]], .5], ['schraube', 8, 30, .8, { w: 'z' }], ['schraube', 92, 30, .8, { w: 'z' }]] },
  93: { teile: [['rohr', 30, 18, 60, 1.5, 'm', 1, { w: 10 }], ['motor', 82, 32, 17, 5.6, { w: 190 }], ['motor', 65, 28, 12, 4, { w: 10 }], ['stab', 78, 48, 8, 1.1, { w: 60 }], ['akku', 77, 87, 11, 3, { w: 'z' }], ['akku', 86, 87, 11, 3, { w: 'z' }], ['akku', 95, 87, 11, 3, { w: 'z' }], ['akku', 81, 95, 11, 2.6, { w: 'z' }], ['akku', 91, 95, 11, 2.6, { w: 'z' }], ['kabel', [[84, 78], [84, 62], [80, 48], [80, 38]], .6], ['kabel', [[72, 46], [73, 70], [78, 78]], .7, { blank: true }]] },
  95: { stoff: 'k', dick: .16, teile: [['linse', 80, 12, 11, 6.6, 40, { w: -8 }], ['ring', 80, 12, 16, 9, .6, { w: -8 }], ['ring', 80, 12, 14, 7.8, .5, { w: -8 }], ['rohr', 31, 28, 34, .8, 'm', 1, { w: -48 }], ['rohr', 27, 63, 40, .8, 'm', 1, { w: 52 }], ['feder', 22, 40, 14, 1, 14, 2, { w: -40 }], ['feder', 42, 72, 14, 1, 14, 2, { w: 52 }], ['scheibe', 53, 94, 19, 3.6, 16, 'm', .8], ['stab', 39, 86, 10, 1, { w: 90 }], ['schraube', 10, 48, 1, { w: 'z' }], ['schraube', 50, 15, 1, { w: 'z' }]] },
  96: { dick: .4, teile: [['block', 38, 37, 50, 21, 'm', .55, 26, { w: 52, z: 4 }], ['block', 46, 44, 50, 21, 'm', .55, 26, { w: 52, z: -4 }], ['platine', 74, 74, 13, 36, { w: 52 }], ['stecker', 70, 91, 8, 4, { w: -30 }], ['stecker', 79, 85, 6, 2.6, { w: -30 }], ['stecker', 88, 81, 8, 4, { w: -30 }]] },
  97: { teile: [['akku', 46, 56, 50, 8.4, { w: -26 }], ['platine', 42, 34, 34, 7, { w: -26, z: 5 }], ['stecker', 55, 27, 6, 9, { w: -26 }], ['stecker', 29, 58, 5, 9, { w: -26 }], ['stab', 58, 60, 8, .8, { w: -26 }]] },
  98: { zonen: [[0, 0, 100, 19, 'm', .6], [0, 19, 100, 100, 'k', 1.2]], teile: [['ring', 25, 4, 4.6, 1.8, 1], ['ring', 73, 4, 4.6, 1.8, 1], ['ring', 50, 8, 5, 2, 1], ['stab', 50, 17, 10, 1, { w: 90 }], ['motor', 50, 31, 13, 5, { w: -90 }], ['akku', 50, 76, 32, 4.4, { w: 90 }], ['platine', 50, 52, 10, 16, { z: 3 }], ['schraube', 38, 94, .8, { w: 'z' }], ['schraube', 62, 94, .8, { w: 'z' }]] },
  99: { teile: [['block', 50, 2, 16, 3, 'm', .9, 10], ['stab', 48, 12, 14, .9, { w: 90 }], ['motor', 47, 27, 13, 4.4, { w: -90 }], ['akku', 47, 48, 24, 3.6, { w: 90 }], ['platine', 57, 60, 5, 16, { z: 4 }], ['spule', 50, 84, 6, 2.2, 6, .4], ['scheibe', 50, 95, 14, 2.4, 6, 'm', .4]] },
  100: { dick: .5, teile: [['motor', 62, 22, 12, 6, { w: 'z' }], ['motor', 66, 77, 12, 6, { w: 'z' }], ['ring', 60, 47, 10, 11, 1], ['ring', 60, 47, 5.6, 6, .9], ['motor', 60, 47, 14, 3.6, { w: 'z' }], ['platine', 46, 64, 12, 22, { w: 8 }], ['akku', 80, 60, 18, 2.6, { w: 84 }], ['akku', 88, 60, 18, 2.6, { w: 84 }], ['kabel', [[54, 24], [40, 40], [44, 58]], .4], ['kabel', [[60, 76], [48, 74], [46, 68]], .4], ['schraube', 30, 12, .8, { w: 'z' }], ['schraube', 90, 88, .8, { w: 'z' }]] },
  101: { teile: [['motor', 60, 30, 24, 9, { w: 90 }], ['motor', 76, 52, 12, 5, { w: 90 }], ['tank', 25, 26, 32, 38], ['tank', 87, 34, 9, 36], ['rohr', 28, 22, 26, 2, 'k', 1.4, { w: 90 }], ['feder', 92, 76, 14, 5.6, 8, 2.4, { w: 90 }], ['kabel', [[56, 46], [50, 80], [70, 90], [88, 92]], .6], ['platine', 50, 14, 10, 6], ['schraube', 40, 60, .8, { w: 'z' }], ['schraube', 72, 86, .8, { w: 'z' }]] },
  103: { teile: [['kabel', [[50, 40], [44, 50], [50, 58]], .5], ['block', 50, 37, 5, 6, 'm', .7], ['akku', 50, 66, 17, 3.4, { w: 90 }], ['platine', 50, 84, 13, 24, { z: 2 }], ['feder', 50, 70, 7, 1.6, 6, 2.2, { z: -5 }], ['stab', 50, 70, 22, .8, { z: -5 }]] },
  105: { dick: .05, teile: [...[[32, 15], [44, 15], [57, 15], [70, 15], [24.5, 70], [37, 70], [50.5, 70], [63, 70], [74, 70]].map(([x, y]) => ['scheibe', x, y, 2.6, 2.6, 12, 'm', 1.4]), ['stab', 6, 93, 3, .6, { w: 60 }], ['stab', 94, 93, 3, .6, { w: 120 }]] },
  106: { dick: .3, teile: [['feder', 43, 86, 3, 1.2, 4, 2, { w: 90 }], ['ring', 34, 34, 20, 12, .9, 'd', 3, { w: 24, z: 3 }], ['ring', 38, 38, 18, 10, .9, 'd', 3, { w: 30, z: 1 }], ['ring', 42, 42, 17, 9, .9, 'd', 3, { w: 34, z: -1 }], ['ring', 46, 46, 16, 8, .9, 'd', 3, { w: 38, z: -3 }]] },
  107: { stoff: 'h', dick: .12, voll: true, steg: 1.6, kanten: { sigma: 1.3, viel: .75, min: 16 }, teile: [['stab', 50, 42, 9, .5, { w: 24, z: 7 }], ['stab', 57, 45, 7, .6, { w: -14, z: 7 }], ['scheibe', 52, 44, 2, 2, 12, 'm', .8, { z: 6 }]] },
  108: { stoff: 'h', dick: .6, voll: true, steg: 1.6, kanten: { sigma: 1.2, viel: .75, min: 14 }, teile: [['stab', 33, 80, 9, .4, 'h', 6], ['stab', 66, 82, 7, .4, 'h', 6]] },
  110: { teile: [['stab', 6, 15, 10, 1.2], ['rohr', 17, 14, 15, 4.6, 'm', 1.2], ['scheibe', 37, 13, 3.4, 8, 24, 'm', .5], ['scheibe', 45, 13, 3.4, 8, 24, 'm', .5], ['motor', 73, 13, 24, 8, { w: 180 }], ['block', 53, 33, 6, 10, 'm', .3], ['kabel', [[58, 34], [66, 46], [68, 62], [70, 74]], .7], ['kabel', [[62, 34], [70, 46], [72, 62], [76, 74]], .7], ['akku', 45, 90, 22, 4.4, { w: 'z' }], ['akku', 56, 90, 22, 4.4, { w: 'z' }], ['akku', 67, 90, 22, 4.4, { w: 'z' }], ['akku', 78, 90, 22, 4.4, { w: 'z' }], ['akku', 89, 90, 22, 4.4, { w: 'z' }], ['schraube', 56, 5, .9, { w: 'z' }], ['schraube', 90, 22, .9, { w: 'z' }]] },
  111: { teile: [['motor', 32, 34, 14, 7.6, { w: 90 }], ['stab', 32, 70, 12, 1.6, { w: 90 }], ['scheibe', 32, 84, 17, 2, 10, 'm', .5], ['block', 38, 72, 5, 3, 'm', .8], ['akku', 88, 20, 16, 2, { w: 0 }], ['akku', 88, 32, 16, 2, { w: 0 }], ['platine', 62, 30, 14, 4], ['kabel', [[78, 24], [66, 38], [52, 36], [40, 28]], .5], ['schraube', 20, 60, .7, { w: 'z' }], ['schraube', 46, 60, .7, { w: 'z' }]] },
  113: { teile: [['linse', 14, 86, 6, 7, 40], ['ring', 14, 86, 9, 9.6, 1.4], ['ring', 14, 86, 6.6, 7.4, 1], ['platine', 32, 78, 9, 14, { w: -10 }], ['akku', 66, 47, 30, 4.4, { w: 8 }], ['akku', 66, 58, 30, 4.4, { w: 8 }], ['kabel', [[50, 48], [38, 52], [32, 62], [30, 74]], .5], ['schraube', 32, 22, .9, { w: 'z' }], ['schraube', 64, 74, .9, { w: 'z' }]] },
  114: { dick: .7, teile: [...[[47, 25], [48, 42], [48, 58], [47, 74], [86, 25], [86, 42], [86, 58], [86, 74]].flatMap(([x, y]) => [['linse', x, y, 4.6, 5, 34], ['scheibe', x, y, 5.4, 5.8, 6, 'm', .5, { z: -5 }]]), ['motor', 47, 6, 9, 4, { w: 90 }], ['motor', 77, 7, 8, 3.6, { w: 90 }], ['platine', 20, 50, 12, 46, { z: -6 }], ['kabel', [[20, 28], [34, 12], [47, 10]], .5], ['kabel', [[20, 72], [36, 92], [60, 94]], .5]] },
  115: { dick: .3, teile: [['tank', 41, 72, 26, 16, 'm', .8], ['ring', 41, 82, 11, 2.4, 1], ['kabel', [[41, 84], [56, 88], [66, 86]], .5], ['stab', 41, 77, 4, .8, { w: 'z' }]] },
  116: { leer: true, blick: [[50, 82], [26, 64]], teile: [
    ['flaeche', [[.5, 39.5], [50, 76, 24], [50, 88, 24], [1, 51.5]], .9, 'm', .5], ['flaeche', [[50, 76, 24], [95, 41.5], [95, 53], [50, 88, 24]], .9, 'm', .5], ['flaeche', [[.5, 39.5], [45, 5, -24], [45, 15, -24], [1, 51.5]], .9, 'm', .5], ['flaeche', [[45, 5, -24], [95, 41.5], [95, 53], [45, 15, -24]], .9, 'm', .5],
    ['flaeche', [[1, 51.5], [50, 88, 24], [95, 53], [45, 15, -24]], .4, 'm', .5], ['flaeche', [[27, 71, 13], [50, 88, 24], [95, 53], [71, 33, -12]], .4, 'm', .5], ['flaeche', [[27, 59, 13], [28.6, 60.2, 13.6], [28.6, 72, 13.6], [27, 71, 13]], 1.6, 'm', 1],
    ['flaeche', [[52, 84, 22], [100, 44, -2], [100, 48, -2], [52, 88, 22]], .8, 'm', 1.2], ['flaeche', [[3, 47, 0], [48, 13, -23], [48, 17, -23], [3, 51, 0]], .8, 'm', 1.2], ['flaeche', [[20, 66, 8], [21.6, 67, 8], [21.6, 98, 8], [20, 98, 8]], .8, 'm', 1], ['flaeche', [[78, 66, 4], [98.6, 77.5, 4], [98.6, 80, 4], [78, 68.5, 4]], .8, 'm', 1],
    ...[[27.8, 63, 14.4], [27.8, 68, 14.4], [95, 45, 1], [95, 49, 1], [4, 45, 1]].map(([x, y, z]) => ['schraube', x, y, .6, { w: 'z', z }])
  ] },
  117: { leer: true, blick: [[51, 46], [51, 65]], teile: [
    ['rohr', 51, 50, 97, 1, 'm', 1, { w: 90 }], ['rohr', 51, 22, 34, .8, 'm', 1, { w: 90 }], ['stab', 51, 1, 1.4, 2, { w: 90 }], ['stab', 51, 99, 1.4, 2, { w: 90 }], ['feder', 51, 10, 10, .7, 9, 1.6, { w: 90 }],
    ...[[24.5, 28.6], [43.5, 48], [62, 67.2], [83, 88.4]].flatMap(([o, u]) => {
      const rand = (y) => [[4, y, 4], [28, y + .9, 11], [74, y + .9, 11], [95, y, 4], [95, y - .7, -1], [51, y - 1.3, -11], [4, y - .7, -1], [4, y, 4]], a = rand(o), b = rand(u);
      return [['kabel', a, .3, { blank: true }], ['kabel', b, .3, { blank: true }], ...a.slice(0, 7).map((p, k) => ['kabel', [p, b[k]], .22, { blank: true }]), ...[.2, .4, .6, .8].map((q) => ['kabel', [[4 + 91 * q, u + .7, 9], [4 + 91 * q, u - .9, -6]], .18, { blank: true }]), ['ring', 51, u + .4, 1.5, .5, .5, 'k', 3]];
    })
  ] },
  118: { stoff: 'h', blick: [[77, 80], [24, 74]], dick: .16, voll: true, steg: 1.8, maske: [[0, 69], [38, 64.4], [66, 64.4], [100, 64.4], [100, 100], [0, 100]], teile: [['schraube', 96.5, 76, .9, { w: 'z', z: 4 }], ['schraube', 77, 81, .9, { w: 'z', z: 4 }], ...[[8, 76], [39, 79], [80, 73], [96, 70]].map(([x, y]) => ['stab', x, y, 5, .5, { w: 90 }]), ['stab', 24, 72, 4, .5, { w: 90 }], ['stab', 62, 73, 4, .5, { w: 90 }]] },
  119: { teile: [['stab', 49, 11, 22, 1.5, { w: 90 }], ['stab', 49, 40, 46, 1, { w: 90 }], ['scheibe', 49, 27, 13, 3, 10, 'd', 2], ['ring', 49, 45, 9, 3, 1], ['ring', 49, 60, 8, 3, 1]] },
  120: { teile: [['motor', 52, 62, 20, 9, { w: -90 }], ['ring', 50, 29, 10, 4, 1.4], ['ring', 50, 31, 14, 5.6, .9], ['kabel', [[52, 74], [64, 84], [84, 82]], .7], ['block', 76, 75, 5, 7, 'm', .5], ['schraube', 35, 63, .9, { w: 'z' }], ['schraube', 66, 63, .9, { w: 'z' }], ['schraube', 30, 90, .9, { w: 'z' }]] }
};

/** Vermessene Körper aus dem ersten Paket-Rätsel. lupe: Sekunden nach der Lösung, Ort und Größe in Punkten des Shopfotos. */
const VERMESSEN = {
  92: { modell: 'wasserkocher', mitte: [505, 480], skala: 1.27, klein: .8, von: [82, -300], kachel: [195, 170, 620], lupe: [[.8, 980, 300, 0], [1.25, 705, 420, 150], [1.7, 453, 540, 165], [2.15, 450, 715, 165], [2.5, 100, 860, 0]] },
  85: { modell: 'oelflasche', mitte: [422, 468], skala: 1.42, klein: .9, von: [-84, 300], kachel: [115, 160, 615], lupe: [[.8, 60, 120, 0], [1.3, 395, 360, 160], [1.65, 400, 380, 165], [2.1, 484, 690, 165], [2.5, 860, 860, 0]] },
  112: { modell: 'flugscheiben', mitte: [600, 602], mitteY: 1118, skala: .83, klein: 1, gross: 1.42, von: [18, -330], kachel: [0, 525, 665], schild: [790, 1134, 30, 34], lupe: [[.85, 40, 1200, 0], [1.25, 176, 1000, 130], [1.7, 180, 720, 135], [1.95, 190, 700, 135], [2.45, 955, 850, 214], [3.25, 965, 845, 214], [3.52, 965, 845, 0]] }
};
/** Deko vom Foto, auf die nach der Lösung das Schild „Nicht dabei.“ zeigt: Ort des Schilds und seiner Spitze im Bild. */
const DEKO = { 116: [770, 726, -70, 74], 117: [772, 838, -116, 74], 118: [748, 712, -60, 96] };
/** Was der Scanner färbt. Holz und Stoff sind im Röntgenbild so orange wie Kunststoff. */
const FARBE = { m: ['Metall', 'metall', 'Blau ist Metall.'], g: ['Glas', 'glas', 'Grün ist Glas.'], k: ['Kunststoff', 'kunststoff', 'Orange ist Kunststoff.'], h: ['Holz', 'kunststoff', 'Orange ist Holz.'] };
const STOFFE = { 59: 'gm', 85: 'gk', 92: 'mk', 112: 'km', 95: 'gmk', 113: 'gm', 114: 'gm', 86: 'k', 105: 'mk', 106: 'k', 107: 'h', 108: 'h', 116: 'm', 117: 'm', 118: 'h', 119: 'k', 71: 'm', 91: 'm', 77: 'm', 60: 'm', 98: 'm', 87: 'mk' };
/** Schwer zu erkennen, kommt deshalb als letztes Paket dran. */
const GEMEIN = [112, 105, 106, 86, 119, 108, 61, 71, 65, 103, 115, 107, 118, 59, 116, 114, 97, 87];

/** Was durch den Scanner fährt: Einzahl, Mehrzahl und wie die Liste am Ende heißt. */
const KISTE = { karton: ['Paket', 'Pakete', 'Packzettel'], koffer: ['Koffer', 'Koffer', 'Gepäckliste'], geschenk: ['Geschenk', 'Geschenke', 'Wunschzettel'] };
/** Die drei Fragen: was oben steht und, wenn es anders klingen soll, was die Stimme sagt. */
const FRAGEN = (w, viele) => [
  [[`Was ist|im ${w}?`], [`Und in|${w} zwei?`, `${w} zwei.`], [`${w} drei|ist gemein.`, `${w} drei ist richtig gemein.`]],
  [['Erkennst|du es?', 'Erkennst du es im Röntgenbild?'], ['Und was|ist das?'], ['Jetzt wird|es schwer.', 'Jetzt wird es richtig schwer.']],
  [['Rate mal,|was drin ist.'], ['Zu leicht?|Dann hier.'], ['Und jetzt?|Gut gucken.', 'Und jetzt? Gut hingucken.']],
  [[`Drei ${viele},|drei Rätsel.`], ['Nummer|zwei.'], ['Das letzte|ist fies.']]
];
const SCHLUSS = [['Wie viele|hattest du?'], ['Alle drei|erkannt?', 'Hast du alle drei erkannt?'], ['Drei von|drei?', 'Hast du drei von drei?']];

const passend = (text, breite, groesste) => { let px = groesste; while (textBreite(text, px) > breite && px > 40) px -= 2; return px; };
const EIN = { der: 'Ein', die: 'Eine', das: 'Ein' };

async function roentgen(x) {
  const { z, inhalte, sage } = x, kiste = x.wahl('kiste', Object.keys(KISTE)), [was, viele, zettelwort] = KISTE[kiste], stueck = x.stueck('neugier', 'pop', 'druck'), B = schlagVon(stueck);
  const ps = auswahl(x, 3).ps.map((p) => [GEMEIN.includes(p.id) ? 30 - GEMEIN.indexOf(p.id) + z() * 6 : z() * 10, p]).sort((a, b) => a[0] - b[0]).map((e) => e[1]);
  const lang = (s, ohne) => (s ? s.dauer : ohne), sprache = [], chips = [], runden = [], fragen = x.wahl('fragen', FRAGEN(was, viele)), hell = x.wahl('schluss', SCHLUSS);
  /** Text fürs Bild in zwei Zeilen und der Satz für die Stimme. Wer den Text ändert, hört auch den geänderten. */
  const rede = (name, [zeigt, sagt = flach(zeigt)]) => { const t = x.text(name, zeigt); return [zweizeiler(t), t === zeigt ? sagt : flach(t)]; };
  const groesse = (zeilen, px) => Math.min(...zeilen.map((s) => passend(s, 850, px))), sag = (ab, satz) => { if (satz) sprache.push({ ab, satz }); };
  let an = -.5;
  for (const [n, p] of ps.entries()) {
    const i = inhalte[p.id], eigen = VERMESSEN[p.id], plan = BAUPLAN[p.id] || {}, schild = eigen?.schild || DEKO[p.id], [zeilen, satz] = rede(['haken', 'satz1', 'satz2'][n], fragen[n]);
    const tipp = [...(STOFFE[p.id] || 'mk')].find((k) => !chips.some((c) => c[0] === FARBE[k][0]));
    const frage = await sage(satz), hilfe = tipp && await sage(n ? FARBE[tipp][2] : `Kleiner Tipp: ${FARBE[tipp][2]}`), loesung = await sage(`${EIN[i.der]} ${i.wort}!`), dazu = await sage(p.id === 112 ? 'Nur die Katze ist nicht dabei.' : `${i.der[0].toUpperCase()}${i.der.slice(1)} ${KANN[p.id]}.`);
    const ab = n ? an + .4 : .1, tippAb = ab + lang(frage, n === 2 ? 1.7 : 1.1) + (n ? .12 : .55), tippEnde = tipp ? tippAb + lang(hilfe, 1.6) : tippAb;
    // Der Zähler läuft im Takt der Musik, die Lösung fällt auf einen Schlag
    const scan = n ? an + 1.2 : 1.05, nah = scan + (n ? .65 : .75), zahl = aufSchlag(Math.max(nah + (eigen?.gross ? 1.1 : n ? .3 : .9), tippEnde - .9), B), loes = zahl + 3 * B, dazuAb = loes - .06 + lang(loesung, .9) + .16;
    sag(ab, frage); if (tipp) { sag(tippAb, hilfe); chips.push([...FARBE[tipp].slice(0, 2), +(tippAb + (hilfe ? .25 : 0)).toFixed(2)]); }
    sag(loes - .06, loesung); sag(dazuAb, dazu);
    const passt = i.fakten.map((f, k) => k).filter((k) => textBreite(i.fakten[k], 58) < 800), mein = x.p?.id === p.id && x.i.fakten.roh.findIndex((f) => textBreite(f, 58) < 800);
    runden.push({
      produkt: p.id, frage: zeilen, fpx: groesse(zeilen, 144), loesung: i.wort, lpx: passend(i.wort, 800, 122), zusatz: mein >= 0 && mein !== false ? x.i.fakten[mein] : i.fakten[passt.length ? z.aus(passt) : 0], zusatzAb: loes + .7, kurz: i.wort,
      zeiten: { an, scan, nah, zahl, loes, ...(eigen?.gross ? { streu: nah + 1.55 } : {}) }, ...(schild ? { schild, schildAb: loes + (eigen ? 2.5 : 1.1) } : {}),
      ...(eigen ? { ...eigen, lupe: eigen.lupe.map(([t, ...r]) => [loes + t, ...r]) } : { relief: { bild: freisteller(p.id), plan }, modell: 'relief', mitte: [450, 450], skala: 1, klein: .6, von: [[26, -84], [-22, 80], [30, 88]][n], kachel: null, lupe: null, blick: plan.blick || punkte(plan) })
    });
    an = Math.max(loes + (eigen?.schild ? 3.9 : schild ? 3 : 2.5), dazuAb + lang(dazu, 1.3) + .1);
  }
  const zettel = an, [schluss, ruf] = rede('frage', hell), und = await sage('Und?'), wieviele = await sage(ruf), link2 = await sage(PROFIL.replace('Den Link', 'Alle drei').replace('im Profil', 'über den Link im Profil'));
  sag(zettel + .22, und); const vielAb = zettel + .22 + lang(und, .3) + .1; sag(vielAb, wieviele);
  const link = aufSchlag(Math.max(zettel + 2.6, vielAb + lang(wieviele, 1.1) + 1.1), B); sag(link - 1, link2);
  return {
    vorlage: '/Marketing/cgi/spot/roentgen.html', musik: { stueck }, titelbild: runden[0].zeiten.nah + .5, produkte: ps, sprache, hook: flach(runden[0].frage.join(' ')), titel: `Paket-Rätsel: ${ps.map((p) => inhalte[p.id].wort).join(', ')}`, crf: 21,
    cfg: {
      relief: '/studio/leinwand/relief.js', kiste, was, zettel: zettelwort, zaehler: x.wahl('zaehler', ['zahl', 'uhr', 'punkte']), takt: B, schluss, spx: groesse(schluss, 128), dauer: +(Math.max(link + 2.6, link - 1 + lang(link2, 0) + .5)).toFixed(3), runden, chips, legende: [],
      zeiten: { katze: 1e9, zettel, frage: zettel + .18, zeilen: zettel + .16, haken: Math.min(vielAb + lang(wieviele, 1.1) * .6, zettel + 2), kommentar: vielAb + lang(wieviele, 1.1), link }
    }
  };
}

/** Zwei Stellen, auf denen nach der Lösung die Röntgenlupe stehen bleibt: die ersten großen Teile im Bauplan. */
function punkte({ teile = [] }) {
  const RANG = ['motor', 'akku', 'platine', 'spule', 'linse', 'stecker', 'tank', 'feder', 'block', 'scheibe', 'stab'], rang = (t) => RANG.indexOf(t[0]);
  const o = teile.filter((t) => rang(t) >= 0).sort((a, b) => rang(a) - rang(b)).map((t) => [t[1], t[2]]), a = o[0] || [50, 40], b = o.find((q) => Math.hypot(q[0] - a[0], q[1] - a[1]) > 22) || [100 - a[0], 100 - a[1]];
  return [a, b];
}

module.exports = { roentgen };
