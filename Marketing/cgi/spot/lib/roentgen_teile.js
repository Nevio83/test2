// Röntgenmodelle nach den Shopfotos (roentgen.html). Maße in Foto-Pixeln, damit Röntgenbild und Foto deckungsgleich liegen.
// Innen steht nur, was in products.json steht oder auf den Shopfotos zu sehen ist (Edelstahltopf, Thermometer, Pumpe mit Schlauch, Akku …).
import { loft, drehkoerper, rohr, glatt, kreis, kasten, feder, zylinder, kugel, ecken, M, D } from './roentgen.js';
const KU = [.016, 0, 0], KD = [.026, 0, 0], GL = [0, .030, 0], ST = [0, 0, .20], ED = [0, 0, .11];
const T = (netz, a, k = 1, o = {}) => ({ netz, a, k, ...o });
const schale = (f, d, a) => [T(f(0), a), T(f(d), a, -1)];

/* ---------- 92 Retro-Wasserkocher: Foto 900×900, Achse x = 448, Blick 7° von oben ---------- */
export function wasserkocher() {
  const x0 = 448, y0 = 480, al = 7 * D, P = (x, y, z = 0) => [x - x0, (y0 + z * Math.sin(al) - y) / Math.cos(al), z], Y = (y) => P(0, y)[1], o = [];
  const W = [[126, 236], [133, 262], [143, 292], [155, 330], [162, 350], [175, 390], [188, 430], [200, 470], [213, 510], [223, 550], [229, 585], [233, 612], [235, 640], [234, 690], [229, 712], [223, 732], [214, 750], [198, 768], [170, 784], [120, 792]];
  const wand = (d) => drehkoerper(W.map(([r, y], i) => [Math.max(4, r - d), Y(y) + (i > 16 ? d * .9 : 0)]), 96);
  o.push(...schale(wand, 5, KU));                                                                            // Außenhülle
  const TOPF = W.filter(([, y]) => y <= 690), topf = (d) => drehkoerper([...TOPF.map(([r, y], i) => [r - 17 - d, Y(i ? y : y + 1 - (d ? 2 : 0))]), [TOPF.at(-1)[0] - 40 - d, Y(702) + d]], 96);
  o.push(T(topf(0), ST), T(topf(2.1), ST, -1));                                                              // Edelstahltopf
  o.push(T(drehkoerper([[240, Y(656)], [240, Y(646)]], 96), ST, .55), T(drehkoerper([[234, Y(656)], [234, Y(646)]], 96), ST, -.55));     // Zierring
  o.push(T(drehkoerper([[224, Y(741)], [224, Y(738)]], 96), KU, 1.2));
  o.push(T(rohr(kreis([0, Y(712), 0], 128, [1, 0, 0], [0, 0, 1], 72), 6.5, { rund: true, n: 14 }), ST, .8));  // Heizring
  o.push(T(drehkoerper([[30, Y(772)], [30, Y(716)]], 40), ED, .8), T(drehkoerper([[21, Y(770)], [21, Y(720)]], 40), ED, -.8), T(drehkoerper([[8, Y(776)], [8, Y(712)]], 24), ED));   // Steckkontakt
  o.push(T(kasten(P(500, 738, 30), [58, 24, 46]), ED, .25), T(kasten(P(395, 736, -20), [40, 20, 40]), ED, .25));
  // Deckel
  const DE = [[126, 236], [117, 233], [115, 222], [96, 212], [40, 209]]; o.push(T(drehkoerper(DE.map(([r, y]) => [r, Y(y)]), 72), ST), T(drehkoerper(DE.map(([r, y]) => [r - 3, Y(y + 3)]), 72), ST, -1));
  o.push(T(drehkoerper([[108, Y(246)], [108, Y(239)]], 60), KU, 1.3));
  o.push(T(drehkoerper([[40, Y(212)], [30, Y(204)], [24, Y(192)], [34, Y(180)], [46, Y(174)]], 40), KU), T(drehkoerper([[48, Y(175)], [49, Y(170)], [46, Y(163)]], 40), ED, .8), T(zylinder([0, Y(225), 0], [0, Y(176), 0], 5), ST, 1.2));
  // Tülle: Keil aus Stahl
  const tl = (d) => loft([{ c: P(234, 277), u: [25 - d, 21 - d, 0].map((v, i) => i ? -v * -1 : v), v: [0, 0, 24 - d], e: 2.4 }, { c: P(262, 296), u: [22 - d * .7, 32 - d, 0], v: [0, 0, 44 - d], e: 2.2 }, { c: P(300, 314), u: [13 - d * .5, 52 - d, 0], v: [0, 0, 66 - d], e: 2 }], 40);
  o.push(T(tl(0), ST, .9), T(tl(2.2), ST, -.9));
  // Griff
  const GR = glatt([[583, 285], [625, 284], [668, 292], [698, 314], [716, 341], [742, 400], [757, 440], [771, 481], [775, 505], [768, 534], [748, 559], [718, 576], [676, 580]].map(([x, y]) => P(x, y)), 6);
  o.push(T(rohr(GR, [27, 24], { n: 28 }), KU), T(rohr(GR.slice(1, -1), [20, 17], { n: 28 }), KU, -1));
  o.push(T(rohr([P(582, 285), P(625, 284)], [28, 25]), ST), T(rohr([P(584, 285), P(623, 284)], [25.6, 22.6]), ST, -1), T(rohr([P(674, 580), P(718, 578)], [26, 24]), ST), T(rohr([P(676, 580), P(716, 578)], [23.6, 21.6]), ST, -1));
  for (const [a, b] of [[[565, 285], [640, 285]], [[655, 581], [732, 574]]]) o.push(T(zylinder(P(...a), P(...b), 4.5), ST, 1.3), T(zylinder(P(...b), P(b[0] + 7, b[1]), 9), ST, 1.3));
  // Thermometer vorn, Fühler nach innen
  const zg = 208, sn = [0, .16, .987], G = P(453, 540, zg + 12), hoch = [0, .987, -.16], re = [1, 0, 0], sch = (r, a, b) => loft([a, b].map((t) => ({ c: [G[0] + sn[0] * t, G[1] + sn[1] * t, G[2] + sn[2] * t], u: re.map((v) => v * r), v: hoch.map((v) => v * r) })), 56);
  o.push(T(sch(74, -4, 8), ST, .9), T(sch(49, -5, 9), ST, -.9), T(sch(50, -4, 0), ST, .4), T(sch(46, 5, 9), GL, 1.0), T(sch(5, 0, 9), ST), T(rohr([G, [G[0] - G[0] * .3, G[1] + 8, 118]], 5.5), ST));
  o.push(T(rohr([[G[0] + 12, G[1] - 3, G[2] + 5], [G[0] - 40, G[1] + 6, G[2] + 5]], (q) => 3.4 - 2.4 * q), ST, 2));
  // Schalter
  o.push(T(rohr([P(676, 660), P(700, 664), P(735, 668), P(757, 670)], (q) => [8 + 10 * q, 12 + 12 * q]), ED, .30), T(rohr([P(640, 664), P(700, 666)], 4), ST));
  return { teile: o, x0, y0, al, groesse: 900 };
}

/* ---------- 85 Öl-Sprühflasche: Foto 900×900, Achse x = 432, Blick 5° von oben; ohne Öl, so wie sie im Paket liegt ---------- */
export function oelflasche() {
  const x0 = 432, y0 = 480, al = 5 * D, P = (x, y, z = 0) => [x - x0, (y0 + z * Math.sin(al) - y) / Math.cos(al), z], Y = (y) => P(0, y)[1], o = [];
  const G = [[75, 300], [75, 338], [84, 344], [102, 351], [104.5, 370], [108, 424], [112, 478], [115.5, 532], [118.5, 595], [121, 650], [122.5, 712], [120.5, 730], [111, 739]];
  const I = [[66, 300], [66, 340], [76, 348], [93, 355], [96, 372], [99.5, 424], [103.5, 478], [107, 532], [110, 595], [112, 650], [112, 690], [108, 707], [90, 716]];
  const glas = (L) => loft(L.map(([r, y]) => ({ c: P(433.4 - 3.8 * Math.max(0, Math.min(1, (y - 580) / 130)), y), u: [r, 0, 0], v: [0, 0, r] })), 96);
  o.push(T(glas(G), GL), T(glas(I), GL, -1));                                                                 // Glas mit dickem Boden
  // Kopf: schräge Haube, hohl
  const H = [[186, 424, 503, 26], [190, 408, 510, 40], [200, 383, 513, 56], [210, 366, 516, 67], [222, 351, 522, 78], [240, 335, 529, 88], [262, 333, 532, 96], [300, 332, 533, 100], [350, 330, 534, 102]];
  const haube = (d) => loft(H.map(([y, l, r, z], i) => ({ c: P((l + r) / 2, y + (i < 3 ? d : 0)), u: [(r - l) / 2 - d, 0, 0], v: [0, 0, z - d], e: 2.2 })), 72);
  o.push(T(haube(0), KD), T(haube(6), KD, -1));
  o.push(T(drehkoerper([[96, Y(322)], [96, Y(316)]], 72), KU, 1.0), T(drehkoerper([[84, Y(348)], [84, Y(304)]], 72), KU, .9), T(drehkoerper([[78, Y(348)], [78, Y(304)]], 72), KU, -.9));   // Gewindering
  const DU = glatt([[395, 312], [394, 282], [384, 258], [360, 243], [326, 236]].map(([x, y]) => P(x, y)), 6);
  o.push(T(rohr(DU, 8.5), KD), T(rohr(DU, 4), KD, -1), T(rohr([P(350, 238), P(324, 236)], 9.5), KD), T(rohr([P(350, 238), P(324, 236)], 5), KD, -1));   // Kanal zur Düse
  const kn = (r, a, b) => rohr([P(508, 274, a), P(508, 274, b)], r, { n: 32 }); o.push(T(kn(14, 62, 92), KU, 1.6), T(kn(10, 58, 87), KU, -1.6));      // Umschalter
  // Pumpe mit Feder und Ansaugschlauch
  const pu = (r, a, b) => rohr([P(395, a), P(395, b)], r, { n: 32 });
  o.push(T(pu(17, 306, 430), KD), T(pu(12.5, 310, 426), KD, -1), T(pu(21, 306, 356), KU), T(pu(17, 306, 356), KU, -1), T(pu(11, 384, 398), KD, 1.2), T(pu(5, 300, 392), KD, 1.1));
  o.push(T(feder([P(395, 0)[0], Y(424), 0], 8.6, Y(400) - Y(424), 4, 1.5), ST, 2.2), T(feder([P(395, 0)[0], Y(382), 0], 8.6, Y(330) - Y(382), 6, 1.5), ST, 2.2), T(kugel(P(395, 418), 5.4), ST, 1.6));
  const SL = glatt([[395, 426], [396, 470], [402, 515], [414, 558], [433, 602], [456, 642], [474, 674], [486, 698]].map(([x, y], i) => P(x, y, i * 3)), 6);
  o.push(T(rohr(SL, 8), KU, 1.5), T(rohr(SL, 4.6), KU, -1.5));
  const fi = (r, a, b) => rohr([P(486 + a * .5, 698 + a * .87, 21), P(486 + b * .5, 698 + b * .87, 21)], r, { n: 32 }); o.push(T(fi(22, -5, 13), KD, 1.1), T(fi(17, -1, 10), KD, -1.1), T(fi(11, -20, -4), KD));
  // Griff
  const gr = (d) => loft([[306, 8], [309, 14], [316, 18], [330, 19], [560, 19], [572, 18], [579, 14], [582, 8]].map(([y, w], i) => ({ c: P(312, y + (i < 4 ? d : -d)), u: [w - d * .8, 0, 0], v: [0, 0, (w + 8) - d], e: 3 })), 48);
  o.push(T(gr(0), KD), T(gr(5), KD, -1), T(kasten(P(342, 327), [30, 30, 40], 6), KU, .7));
  return { teile: o, x0, y0, al, groesse: 900 };
}

/* ---------- 112 Flugscheiben-Werfer: Foto 1200×1200, jede Gruppe mit eigener Lage (Nullpunkt = Mitte der Gruppe) ---------- */
const scheibe = (R, st = 1) => {                                  // Ring mit Nabe und drei verdrehten Flügeln, Achse = z
  const o = [], ring = (r, h) => loft([-h, h].map((z) => ({ c: [0, 0, z], u: [r, 0, 0], v: [0, r, 0] })), 72), R0 = R * .925, h = R * .115;
  o.push(T(ring(R, h), KD, 1.25 * st), T(ring(R0, h + .01), KD, -1.25 * st), T(ring(R * .13, h * 1.3), KD, 1.5 * st), T(ring(R * .055, h * 1.4), KD, -1.5 * st));
  for (let i = 0; i < 3; i++) {
    const w = Math.PI / 2 + i * TAU3, c = [Math.cos(w), Math.sin(w), 0], q = [-Math.sin(w), Math.cos(w), 0], n = 7;
    o.push(T(loft(Array.from({ length: n }, (_, j) => { const p = j / (n - 1), r = R * (.10 + .84 * p), b = R * (.055 + .165 * p ** 1.2), d = R * .030, tw = (52 - 26 * p) * D, cs = Math.cos(tw), sn = Math.sin(tw);
      return { c: [c[0] * r, c[1] * r, 0], u: [q[0] * b * cs, q[1] * b * cs, b * sn], v: [-q[0] * d * sn, -q[1] * d * sn, d * cs], e: 3 }; }), 20), KD, 1.7 * st));
  }
  return o;
};
const TAU3 = Math.PI * 2 / 3;
export function flugscheiben() {
  const S = 1200, g = [], lage = (x, y, z = 0) => [x - S / 2, S / 2 - y, z];
  // Werfer: Pfotenkopf und Griff aus dem Umriss im Foto
  { const cx = 176, cy = 880, o = [], Y = (y) => cy - y;
    const U = [[633, 168, 214, 20], [638, 138, 230, 32], [648, 112, 246, 40], [664, 98, 260, 46], [684, 86, 278, 50], [704, 73, 284, 52], [735, 68, 285, 53], [760, 74, 274, 53], [780, 92, 250, 53], [800, 108, 236, 53], [824, 118, 232, 53], [900, 120, 232, 53], [1040, 120, 230, 52], [1150, 121, 228, 51], [1164, 126, 224, 47], [1173, 140, 210, 34]];
    const h = (d) => loft(U.map(([y, l, r, z], i) => ({ c: [(l + r) / 2 - cx, Y(y) + (i < 3 ? -d : i > 13 ? d : 0), 0], u: [Math.max(3, (r - l) / 2 - d), 0, 0], v: [0, 0, Math.max(3, z - d)], e: 2.3 })), 64);
    o.push(T(h(0), KD), T(h(6.5), KD, -1));
    for (const [x, y, a, b, w] of [[116, 689, 17, 24, .18], [180, 695, 18, 23, -.2], [87, 737, 16, 21, .5], [211, 749, 17, 19, -.6], [148, 753, 36, 29, 0]]) o.push(T(loft([[-8, 1], [2, 1], [7, .8], [10, .45]].map(([z, q]) => ({ c: [x - cx, Y(y), 44 + z], u: [a * q * Math.cos(w), a * q * Math.sin(w), 0], v: [-b * q * Math.sin(w), b * q * Math.cos(w), 0] })), 36), KD, 1.5));
    const zy = (r, a, b, x = 176, z = 0) => rohr([[x - cx, Y(a), z], [x - cx, Y(b), z]], r, { n: 36 });
    o.push(T(zy(27, 690, 770), ST, .35), T(zy(22, 700, 764), ST, -.2), T(zy(9, 684, 776), ST, .7), T(zy(4.6, 590, 700), ST, 1), T(zy(13, 592, 634), KD, 1.3), T(zy(6, 591, 634), KD, -1.3));                  // Motor mit Welle
    o.push(T(zy(25, 936, 1096), ST, .30), T(zy(22, 940, 1092), ST, -.24), T(zy(3.4, 946, 1088), ST, .9), T(zy(8, 929, 937), ST, .8));                                                                        // Akku
    o.push(T(kasten([206 - cx, Y(858), 4], [9, 112, 62], 40), GL, 1.3)); for (const [y, z, w, k] of [[822, -10, 13, 1], [842, 14, 18, 1.4], [872, -4, 15, 1], [895, 12, 11, 1]]) o.push(T(kasten([197 - cx, Y(y), z], [9, w, w], 40), ST, .5 * k));   // Platine
    o.push(T(kasten([221 - cx, Y(852), 0], [18, 36, 14], 6), ST, .5), T(kasten([222 - cx, Y(852), 0], [18, 30, 8], 6), ST, -.5));                                                                               // Ladebuchse
    const tz = (r, a, b) => rohr([[147 - cx, Y(921), a], [147 - cx, Y(921), b]], r, { n: 40 }); o.push(T(tz(18, 40, 60), KD, 1.5), T(tz(13, 38, 57), KD, -1.5), T(tz(5, 30, 44), ST, .5));                    // Taster
    for (const [p, q] of [[[176, 772], [196, 806]], [[168, 772], [160, 900]], [[160, 900], [170, 930]], [[196, 914], [182, 930]]]) o.push(T(rohr(glatt([[...p, 12], [(p[0] + q[0]) / 2 + 9, (p[1] + q[1]) / 2, 20], [...q, 10]].map(([x, y, z]) => [x - cx, Y(y), z]), 5), 2.6), ST, .7));
    g.push({ name: 'werfer', teile: o, ort: lage(cx, cy), w: [9 * D, 0, 0] }); }
  // Scheiben: eine auf dem Werfer, sechs oben links, drei fliegen
  const sch = (x, y, R, w, dreh) => g.push({ name: 'scheibe', teile: scheibe(R, 116 / R), R, ort: lage(x, y), w, dreh });
  sch(174, 580, 160, [-(90 - 9.3) * D, 0, 0], .6);
  for (const [x, y] of [[145, 119], [340, 119], [534, 119], [147, 322], [340, 322], [534, 322]]) sch(x, y, 94, [0, 19 * D, 0], -.03);
  sch(703, 734, 77, [42 * D, 0, 18 * D], .5); sch(702, 952, 73, [35 * D, 0, 20 * D], -.35); sch(776, 1100, 82, [32 * D, 0, 35 * D], .2);
  // Ladekabel
  { const o = [], cx = 931, cy = 412, K = (x, y, z = 0) => [x - cx, cy - y, z];
    const L = [[812, 226], [811, 290], [810, 345]], R = [[1052, 345], [1049, 290], [1047, 226]], ring = [];
    for (let i = 0; i <= 30; i++) { const q = i / 30, w = Math.PI + q * 5 * Math.PI, r = 121 - 19 * Math.sin(Math.PI * q); ring.push([931 + r * Math.cos(w), 412 - r * Math.sin(w), (q - .5) * 26]); }
    const weg = glatt([...L.map(([x, y]) => K(x, y)), ...ring.map(([x, y, z]) => K(x, y, z)), ...R.map(([x, y]) => K(x, y))], 5);
    o.push(T(rohr(weg, 7.5, { n: 12 }), KU, 1.5), T(rohr(weg, 3.4, { n: 10 }), ST, .9));
    o.push(T(kasten(K(813, 160), [40, 56, 20], 4), KD, 1.2), T(rohr([K(813, 188), K(812, 232)], (q) => 11 - 3 * q), KD, 1.2), T(kasten(K(813, 116), [27, 38, 12], 5), ST, .45), T(kasten(K(813, 114), [20, 40, 6], 5), ST, -.45), T(kasten(K(813, 158), [22, 34, 7], 30), ST, .7));
    o.push(T(kasten(K(1047, 157), [53, 62, 22], 6), KD, 1.2), T(rohr([K(1047, 188), K(1047, 232)], (q) => 12 - 4 * q), KD, 1.2), T(kasten(K(1047, 100), [47, 52, 18], 20), ST, .4), T(kasten(K(1047, 96), [41, 56, 13], 20), ST, -.4), T(kasten(K(1047, 106), [38, 42, 6], 20), KD, 1.6), T(kasten(K(1047, 158), [30, 34, 8], 30), ST, .7));
    for (const x of [-13, -4.5, 4.5, 13]) o.push(T(kasten(K(1047 + x, 106), [4, 34, 3], 20), ST, 1)); for (const [x, y] of [[-10, 92], [10, 92]]) o.push(T(kasten(K(1047 + x, y, 9), [9, 9, 3], 20), ST, -.6));
    g.push({ name: 'kabel', teile: o, ort: lage(cx, cy), w: [0, 0, 0] }); }
  // Schachtel aus dünnem Karton
  { const E = [[196, 516], [509, 529], [504, 1117], [196, 1096]], H = [[306, 503], [592, 520], [584, 1083], [306, 1075]], q = (z, L) => L.map(([x, y]) => lage(x, y, z)), acht = (k) => { const p = [...q(60, E), ...q(-60, H)], m = [0, 1, 2].map((i) => p.reduce((a, b) => a + b[i], 0) / 8); return p.map((v) => v.map((x, i) => m[i] + (x - m[i]) * (i === 2 ? k * k : k))); };
    const o = [T(ecken(acht(1)), KU, .55), T(ecken(acht(.985)), KU, -.55)]; g.push({ name: 'schachtel', teile: o, ort: [0, 0, 0], w: [0, 0, 0] }); }
  return { gruppen: g, groesse: S };
}
// Lage einer Gruppe: Ort, Drehung [um x, um y, um z] und Drehung um die eigene Achse
export const lageM = (ort, w = [0, 0, 0], dreh = 0) => M.kette(M.hin(...ort), M.dz(w[2]), M.dx(w[0]), M.dy(w[1]), M.dz(dreh));
