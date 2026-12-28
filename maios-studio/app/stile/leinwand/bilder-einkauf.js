// Gezeichnete Szenen rund um Paket, Laden und Einkauf fürs Wissensvideo, Feld 908 × 908 wie in bilder.js. Aufruf: BILDER.name(K, u, v).

import { TAU, clamp, lerp, E, seg, wuerfel } from './film.js';

const { sin, cos, PI } = Math, M = 454;
const auf = (u, ab = 0, d = .5) => (u <= ab ? 0 : E.rueck(seg(u, ab, ab + d))), weich = (u, ab, d = .6) => E.beide(seg(u, ab, ab + d));
/** Eine Luftblase der Folie; platt = schon geknallt. */
const blase = (K, x, y, r, platt = 0) => (platt ? K.kreis(x, y, r, 'rgba(120,160,180,.28)', { flach: true }).linie([[x - r * .5, y - r * .1], [x + r * .1, y + r * .15], [x + r * .5, y - r * .2]], 'rgba(60,100,125,.55)', r * .1) : K.kreis(x, y, r, 'rgba(214,236,246,.85)', { weite: r * .3, umriss: ['rgba(70,120,150,.6)', r * .09] }).oval(x - r * .32, y - r * .36, r * .26, r * .17, 'weiss', { flach: true }));
const folie = (K, x0, y0, nx, ny, r, knall = () => 0) => { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) blase(K, x0 + i * r * 2.2 + (j % 2 ? r * 1.1 : 0), y0 + j * r * 1.95, r, knall(i, j)); };
const rolle = (K, x, y, r, u, tempo) => { K.kreis(x, y, r, 'stahld').kreis(x, y, r * .82, 'creme', { flach: true }).kreis(x, y, r * .52, '#6B4B33', { flach: true }).kreis(x, y, r * .2, 'stahl', { flach: true }); for (let i = 0; i < 3; i++) { const w = u * tempo + i * TAU / 3; K.linie([[x + cos(w) * r * .22, y + sin(w) * r * .22], [x + cos(w) * r * .48, y + sin(w) * r * .48]], 'creme', r * .1); } };
/** Einkaufswagen von 1937: zwei Körbe auf einem Klappgestell. */
const wagen = (K, u, voll = true, lauf = 5) => {
  K.boden(0, 262, 230, 26, .28);
  K.linie([[-150, -150], [120, 214]], 'stahld', 17).linie([[150, -60], [-130, 214]], 'stahld', 17).linie('M-150 -150C-190 -196 -214 -206 -246 -200', 'stahld', 17).kreis(-246, -200, 15, 'rot');
  if (voll) K.kasten(-66, -168, 70, 110, 10, 'rot').wort('MEHL', -31, -98, 24, 'creme', { deko: true }).kreis(46, -112, 38, 'gruen').kreis(98, -106, 32, 'orange').form('M-112 -70L-130 -186L-94 -190L-86 -70Z', '#D9A25B').kasten(-20, 60, 92, 56, 8, 'gelb').kreis(-62, 84, 30, 'rot');
  for (const [y, b] of [[-84, 1], [84, .86]]) { K.form(`M${-150 * b} ${y}H${150 * b}L${128 * b} ${y + 96}H${-128 * b}Z`, 'rgba(196,204,212,.45)', { weite: 6 }); for (let i = -4; i < 5; i++) K.linie([[i * 33 * b, y], [i * 28 * b, y + 96]], 'stahl', 5); for (const q of [32, 64]) K.linie([[(-150 + q * .22) * b, y + q], [(150 - q * .22) * b, y + q]], 'stahl', 5); K.linie([[-150 * b, y], [150 * b, y]], 'stahld', 11); }
  for (const x of [-130, 120]) K.rad(x, 230, 34, u * lauf, { reifen: 'tinte', felge: 'stahl', speichen: 5, dick: .3 });
};
const zufallsfeld = (() => { const z = wuerfel(94); return Array.from({ length: 21 * 21 }, () => z() < .48); })();
/** QR-Muster mit den drei Suchquadraten; zeige(x, y) entscheidet, ob ein Feld schon da ist. */
const muster = (K, x0, y0, s, zeige = () => true) => {
  const ecke = (x, y) => [[0, 0], [14, 0], [0, 14]].find(([a, b]) => x >= a - (a ? 1 : 0) && x < a + 7 + (a ? 0 : 1) && y >= b - (b ? 1 : 0) && y < b + 7 + (b ? 0 : 1));
  for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) if (!ecke(x, y) && zufallsfeld[y * 21 + x] && zeige(x, y)) K.kasten(x0 + x * s, y0 + y * s, s + .6, s + .6, 0, 'tinte', { flach: true, umriss: null });
};
const sucher = (K, x, y, s, farbe = 'tinte') => K.kasten(x, y, 7 * s, 7 * s, 2, farbe, { flach: true, umriss: null }).kasten(x + s, y + s, 5 * s, 5 * s, 2, 'weiss', { flach: true, umriss: null }).kasten(x + 2 * s, y + 2 * s, 3 * s, 3 * s, 2, farbe, { flach: true, umriss: null });

export const BILDER = {
  // ---------- Kinder mit der Post ----------
  postkind(K, u) {
    K.grund('#BFD9E2', '#F2EBD6', 716, '#A89C84'); K.wolke(180 - u * 12, 170, 56).wolke(730 - u * 9, 260, 42); for (let i = 0; i < 7; i++) K.kasten(i * 150 - 50 - (u * 4) % 150, 758, 116, 26, 8, 'rgba(60,40,20,.13)', { flach: true });
    K.boden(M, 800, 300); const w = sin(u * 2.4) * .03;
    K.bei(M, 560, () => {
      K.linie('M-196 -40C-190 -360 190 -360 196 -40', '#6B3F22', 34);
      for (const [x, y, d, f] of [[-120, -96, -.24, 'creme'], [128, -104, .2, 'weiss'], [82, -132, .02, '#E9D9B8']]) K.bei(x, y, () => K.kasten(-66, -52, 132, 104, 6, f).linie([[-60, -46], [0, 6], [60, -46]], 'rgba(60,40,20,.4)', 5), { dreh: d });
      K.bei(-6, -150 + sin(u * 2.4) * 8, () => {
        K.kreis(0, 0, 112, 'weiss').kreis(0, 10, 92, 'haut', { flach: true }); for (let i = 0; i < 9; i++) { const q = PI + i / 8 * PI; K.kreis(cos(q) * 104, sin(q) * 104, 19, 'weiss', { weite: 5 }); }
        const zu = u % 2.6 > 2.45; for (const x of [-34, 34]) zu ? K.linie([[x - 13, 4], [x + 13, 4]], 'tinte', 6) : K.kreis(x, 4, 12, 'tinte', { flach: true }).kreis(x + 4, 0, 4, 'weiss', { flach: true });
        for (const x of [-58, 58]) K.kreis(x, 34, 17, 'rgba(230,110,90,.42)', { flach: true }); K.linie('M-22 42Q0 66 22 42', 'tinte', 7).linie('M-8 -62Q14 -92 26 -62Q18 -46 4 -58', '#8A5A33', 8);
      });
      K.form('M-222 -62H222L250 186C252 220 228 240 196 240H-196C-228 240 -252 220 -250 186Z', '#A9683A', { weite: 30 }).form('M-222 -62H222L206 66C150 96 -150 96 -206 66Z', '#8E5229', { weite: 22 }).kasten(-26, 48, 52, 62, 8, 'gold');
      K.kasten(-108, 128, 216, 70, 8, 'creme').wort('POST', 0, 182, 56, '#8E2B1E');
      K.bei(166, 150, () => K.kasten(-36, -44, 72, 88, 3, 'rot').kasten(-28, -36, 56, 72, 2, 'creme', { flach: true }).wort('15', 0, 14, 40, 'rot'), { dreh: .16, mass: auf(u, .5, .4) });
    }, { dreh: w });
  },
  // ---------- Luftpolsterfolie ----------
  blasentapete(K, u) {
    K.grund('#EBD9BD', '#F5E9D3', 742, '#8F5E3C'); for (let i = 0; i < 8; i++) K.linie([[i * 130 - 20, 908], [i * 118 + 20, 742]], 'rgba(50,25,10,.25)', 5);
    const x = 512; K.in(`M0 0H${x}V742H0Z`, () => { K.kasten(0, 0, x, 742, 0, '#BFDCE6', { flach: true, umriss: null }); folie(K, 34, 26, 7, 12, 34, (i, j) => (i === 3 && j === 5 && u > 1) || (i === 5 && j === 8 && u > 1.7)); });
    for (const q of [170, 340]) K.linie([[q, 0], [q, 742]], 'rgba(60,100,120,.28)', 4);
    K.bei(200, 330, () => K.kasten(-96, -78, 192, 156, 6, 'gold').kasten(-78, -60, 156, 120, 2, '#8FC4DE', { flach: true }).form('M-78 60L-20 -14L22 32L44 8L78 60Z', 'gruen', { flach: true }).kreis(40, -30, 15, 'gelb', { flach: true }), { dreh: -.03 });
    K.form(`M${x} 0H${x + 190}V500C${x + 190} 566 ${x + 150} 590 ${x + 100} 586C${x + 40} 580 ${x} 604 ${x} 640Z`, '#D5E8EF', { weite: 20 }); K.in(`M${x} 0H${x + 190}V500C${x + 190} 566 ${x + 150} 590 ${x + 100} 586C${x + 40} 580 ${x} 604 ${x} 640Z`, () => folie(K, x + 30, 26, 3, 9, 34)); K.oval(x + 116, 600 + sin(u * 2) * 5, 82, 24, '#A9CBD8', { weite: 8 });
    K.bei(792, 520 + sin(u * 3) * 26, () => K.linie([[0, 40], [0, 160]], 'holz', 24).kasten(-62, -26, 124, 66, 10, 'rot').kasten(-62, 32, 124, 40, 4, 'creme'), { dreh: .12 });
    if (u > 1) K.wort('Plopp!', 286, 640, 64, 'rot', { a: 1 - seg(u, 1.5, 1.7) });
  },
  vorhaenge(K, u, v) {
    K.grund('#D3E4E8', '#F1F6F3'); const p = v ? 1 : weich(u, .5, .8), tuch = (y, f, blume) => { K.form(`M150 ${y}L560 ${y - 96}L790 ${y + 26}L372 ${y + 132}Z`, f, { weite: 18 }); if (blume) for (const [a, b] of [[300, 8], [430, -28], [560, -52], [420, 58], [560, 22], [680, 12]]) { for (let i = 0; i < 5; i++) { const w = i * TAU / 5; K.oval(a + cos(w) * 17, y + b + sin(w) * 8, 12, 6, blume, { flach: true }); } K.kreis(a, y + b, 7, 'gelb', { flach: true }); } };
    K.boden(470, 700, 330, 60, .2); tuch(lerp(610, 500, p), 'rgba(150,200,218,.95)');
    if (p > .4) { const a = seg(p, .4, 1), kn = v ? u : 0; for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) { const s = (i + .5) / 7, t = (j + .5) / 5, x = 150 + 410 * s + 222 * t * (1 - s) + 230 * s * t, y = 500 - 96 * s + 132 * t * (1 - s) + 122 * t * s; blase(K, x, y - 14, 25 * a, v && (i * 3 + j * 5) % 11 === Math.floor(kn * 3) % 11 && kn > .4); } }
    if (!v) { K.g.save(); K.g.globalAlpha *= 1 - .55 * seg(p, .6, 1); tuch(lerp(300, 470, p), 'rgba(246,214,206,.94)', '#D9574A'); K.g.restore(); for (const s of [-1, 1]) K.pfeil(M + s * 330, s < 0 ? 250 : 740, M + s * 330, s < 0 ? 360 : 640, 'rot', 20); }
    else K.bei(604, 470 - Math.abs(sin(u * 4.7)) * 60, () => { for (let i = 0; i < 3; i++) K.kasten(26 + i * 40, -150 - i * 6, 40, 74, 19, 'haut'); K.kasten(-22, -170, 44, 172, 21, 'haut').form('M-26 -140C-40 -230 -10 -286 60 -290C140 -292 166 -232 152 -132C110 -112 20 -112 -26 -140Z', 'haut', { weite: 22 }).kasten(-26, -420, 176, 160, 22, 'himmel'); }, { dreh: .3 });
  },
  rechnerpaket(K, u) {
    K.grund('#C9D3DA', '#EDEFE8', 742, '#9A8A76'); K.boden(M, 800, 330).kasten(150, 752, 610, 40, 4, 'holz').kasten(190, 788, 90, 34, 3, 'holzd').kasten(410, 788, 90, 34, 3, 'holzd').kasten(630, 788, 90, 34, 3, 'holzd');
    K.kasten(210, 210, 490, 546, 14, 'stahl', { weite: 28 }).kasten(236, 240, 438, 260, 8, '#2E3B4C', { flach: true }); rolle(K, 340, 356, 92, u, 2.6); rolle(K, 568, 356, 92, u, 2.6); K.linie([[340, 448], [420, 484], [490, 484], [568, 448]], '#6B4B33', 7);
    K.kasten(236, 528, 438, 74, 6, '#46586C', { flach: true }); for (let i = 0; i < 12; i++) K.kreis(264 + i * 35, 565, 11, sin(u * 5 + i * 2.4) > 0 ? ['rot', 'gelb', 'gruen'][i % 3] : '#25313F', { flach: true }); K.kasten(236, 622, 438, 104, 6, '#B7C2CC', { flach: true });
    const h = 760 * weich(u, .15, 1.1); K.in(`M186 180H724V${180 + h}H186Z`, () => { K.kasten(186, 180, 538, 594, 26, 'rgba(206,232,242,.42)', { flach: true }); for (let j = 0; j < 13; j++) for (let i = 0; i < 12; i++) { const x = 206 + i * 47 + (j % 2 ? 23 : 0), y = 206 + j * 47; if (x < 716) K.kreis(x, y, 18, 'rgba(230,246,252,.34)', { flach: true }).oval(x - 6, y - 7, 5, 3.4, 'rgba(255,255,255,.95)', { flach: true }); } });
    const p = weich(u, 1, .5); if (p > 0) K.linie([[186, 470], [lerp(186, 724, p), 470]], '#C79352', 34, { kappe: 'butt', a: .92 });
  },
  // ---------- Strichcode ----------
  strand(K, u, v) {
    K.grund('#9FD3E6', '#D9EEF0', 330, '#EDD3A0'); K.schein(740, 130, 190, 'gelb', .5).kreis(740, 130, 56, 'gelb'); K.kasten(-20, 226, 960, 120, 0, 'wasser', { flach: true, umriss: null }); for (let i = 0; i < 3; i++) K.linie(`M-20 ${258 + i * 30}${Array.from({ length: 12 }, (_, k) => `q40 ${k % 2 ? 12 : -12} 80 0`).join('')}`, 'rgba(255,255,255,.75)', 6, { strich: [90, 60], lauf: u * (26 + i * 9) });
    K.form(`M-20 344${Array.from({ length: 8 }, (_, k) => `q60 ${(k % 2 ? 16 : -10) + sin(u * 2 + k) * 6} 120 0`).join('')}V376H-20Z`, 'weiss', { flach: true });
    const z = wuerfel(6); for (let i = 0; i < 90; i++) K.kreis(z() * 908, 400 + z() * 500, 2 + z() * 3, 'rgba(150,105,50,.35)', { flach: true, umriss: null });
    const D = '#B98A4B', X = [[210, 34], [286, 16], [350, 44], [430, 16], [492, 16], [560, 44], [632, 26]], p = v === 1 ? weich(u, .15, 1.1) : v > 1 ? 1 : 0;
    if (v < 1) { const n = u * 3.2; [[210, 0], [290, 1], [410, 0], [500, 0], [580, 1]].forEach(([x, strich], i) => { if (n > i) K.linie([[x, 520], [x + (strich ? 66 : 1), 520]], D, 32).linie([[x, 527], [x + (strich ? 66 : 1), 527]], '#D8B071', 12); }); K.wort('Punkt, Strich, Punkt', M - 30, 670, 58, '#7A5423', { a: weich(u, .9, .3) }); }
    else { for (const [x, b] of X) K.linie([[x, 470], [x, lerp(470, 770, p)]], D, b, { kappe: 'butt' }).linie([[x - b * .28, 470], [x - b * .28, lerp(470, 770, p)]], '#96692F', b * .22, { kappe: 'butt' }); if (v > 1) K.wort('0  1  2  3  4  5', 420, 840, 54, '#7A5423', { a: weich(u, .2, .3), deko: true }); }
    if (v < 2) K.bei(v ? 400 : 214 + clamp(u * 3.2, 0, 4.6) * 88, v ? lerp(470, 770, p) : 520, () => { for (let i = 0; i < 4; i++) K.kasten(-78 + i * 48, -118 + (i === 0 || i === 3 ? 20 : 0), 40, 132 - (i === 0 || i === 3 ? 20 : 0), 20, 'haut'); K.form('M-90 -100C-100 -230 -60 -260 20 -260C110 -258 130 -190 116 -96C60 -70 -40 -70 -90 -100Z', 'haut', { weite: 22 }).kasten(-70, -390, 160, 150, 20, 'weiss'); }, { mass: v ? 1 : .62, dreh: v ? 0 : .34 });
  },
  zielscheibe(K, u) {
    K.grund('#E9D6BB', '#F7EFE0'); K.boden(M, 800, 300, 40, .2); K.bei(M - 10, 440, () => { K.kreis(0, 0, 340, 'weiss', { weite: 14 }); for (const [r, b] of [[312, 26], [262, 12], [224, 32], [170, 12], [136, 20], [88, 34], [36, 18]]) K.kreis(0, 0, r, null, { umriss: ['#1D2026', b] }); }, { mass: auf(u, 0, .5) || .01 });
    const w = sin(u * 2.2) * 250; K.linie([[M - 10 + w, 70], [M - 10 + w, 810]], 'rgba(235,50,35,.9)', 9).schein(M - 10 + w, 440, 130, 'rot', .28);
  },
  kaugummi(K, u) {
    K.grund('#CBDCD0', '#EDF3E8', 620, '#3A3F47'); for (let i = 0; i < 9; i++) K.linie([[((i * 120 + u * 90) % 1080) - 80, 640], [((i * 120 + u * 90) % 1080) - 130, 908]], 'rgba(255,255,255,.10)', 7); K.kasten(-20, 606, 960, 30, 0, 'stahl', { flach: true });
    const p = E.aus(clamp(u / .8)), x = lerp(-180, 420, p); K.bei(x, 520, () => { K.boden(0, 92, 220, 26, .35).kasten(-210, -96, 420, 186, 14, 'gelb', { weite: 18 }).form('M-210 -40L210 -70V-10L-210 24Z', 'rot', { flach: true }).wort('KAUGUMMI', -6, 2, 58, 'weiss'); K.kasten(56, 26, 134, 56, 3, 'weiss', { flach: true }); for (let i = 0; i < 16; i++) K.kasten(64 + i * 7.6, 32, [5, 2, 4, 2, 2, 5, 3][i % 7], 44, 0, 'tinte', { flach: true, umriss: null }); });
    const an = u > .85, f = an && u % .16 < .1; K.kasten(700, 190, 150, 250, 16, 'stahld').kasten(718, 214, 114, 96, 8, an ? '#BFF0C4' : '#25313F', { flach: true }).form('M700 400L640 440V470L700 440Z', 'tinte'); if (f || u < .85) K.form('M650 452L560 552H470Z', `rgba(235,45,35,${an ? .5 : .16})`, { flach: true, umriss: null }); K.linie([[440, 556], [600, 556]], 'rgba(235,45,35,.9)', an ? 7 : 3);
    K.wort('Piep!', 330, 250, 130, 'rot', { a: an ? 1 : 0 }); if (an) for (let i = 0; i < 3; i++) K.linie(`M${520 + i * 34} ${180 - i * 16}Q${566 + i * 44} 216 ${520 + i * 34} ${252 + i * 16}`, 'rot', 11, { a: sin(u * 9 - i) * .4 + .5 });
  },
  // ---------- Einkaufswagen ----------
  wagenkorb(K, u, v) {
    K.grund('#F0D9A8', '#F9EDD0', 722, '#B9694A'); for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) if ((i + j) % 2) K.form(`M${i * 130 - 100 - ((u * (v ? 90 : 0)) % 260) + j * 10} ${j ? 908 : 815}h130l12 -92h-126Z`, 'rgba(255,240,215,.35)', { flach: true, umriss: null });
    for (let r = 0; r < 2; r++) { K.kasten(40, 250 + r * 190, 828, 22, 4, 'holzd'); for (let i = 0; i < 13; i++) K.kasten(56 + i * 63 - 0, 250 + r * 190 - 84 - (i * 7 + r * 5) % 3 * 12, 46, 84 + (i * 7 + r * 5) % 3 * 12, 6, ['#D98A5B', '#7FAE9A', '#E3B02C', '#B85C4A', '#8FB3C9'][(i + r * 2) % 5], { weite: 8 }); }
    K.g.save(); K.g.globalAlpha *= .3; K.kasten(0, 0, 908, 722, 0, '#F9EDD0', { flach: true, umriss: null }); K.g.restore();
    K.bei(M + (v ? sin(u * 1.4) * 40 : 0), 540, () => wagen(K, u, !!v, v ? 6 : 0), { mass: 1.18 }); if (!v) { K.linie('M250 210C262 176 306 176 306 214C306 240 278 242 278 272', 'rot', 18, { a: auf(u, .3) ? 1 : 0 }).kreis(278, 304, 11, 'rot', { flach: true }) }
  },
  klappstuhl(K, u) {
    K.grund('#C9DCE0', '#EDF3EC', 730, '#A67B54'); K.boden(M, 806, 280); const p = weich(u, .8, .5), q = weich(u, 1.4, .4);
    K.bei(M, 500, () => { K.linie([[-150, -250], [130, 270]], 'holz', 28).linie([[150, -40], [-150, 270]], 'holzd', 28).kasten(-176, -58, 350, 40, 12, 'holz').kasten(-206, -262, 110, 50, 12, 'holz');
      if (p > 0) K.bei(0, lerp(-420, -66, p), () => { K.form('M-170 -130H170L144 0H-144Z', 'rgba(200,208,214,.6)', { weite: 8 }); for (let i = -4; i < 5; i++) K.linie([[i * 37, -130], [i * 32, 0]], 'stahld', 6); for (const y of [-88, -44]) K.linie([[-164 - y * .1, y], [164 + y * .1, y]], 'stahld', 6); K.linie([[-170, -130], [170, -130]], 'stahld', 14); });
      if (q > 0) for (const s of [-1, 1]) K.bei(s * 142, lerp(420, 282, q), () => K.rad(0, 0, 42, u * 5, { reifen: 'tinte', felge: 'stahl', speichen: 5, dick: .28 })); });
  },
  kinderwagen(K, u) {
    K.grund('#F1CDBE', '#FBE9E0', 734, '#A9B58A'); K.boden(M, 806, 300); K.bei(M, 500, () => { K.linie('M150 -40C230 -90 262 -130 300 -196', 'stahld', 18).kreis(302, -200, 18, 'holzd').linie('M-140 130C-60 190 60 190 140 130', 'stahld', 14);
      K.form('M-236 -40H190C190 80 110 142 -20 142C-150 142 -236 70 -236 -40Z', 'nacht', { weite: 28 }).form('M-236 -40C-236 -190 -120 -240 -10 -232V-40Z', 'blau', { weite: 26 }); for (const x of [-190, -130, -70]) K.linie(`M${x + 40} -44C${x + 10} -120 ${x + 50} -190 -10 -230`, 'rgba(255,255,255,.35)', 6); K.linie([[-240, -40], [194, -40]], 'creme', 16);
      for (const x of [-130, 118]) K.rad(x, 216, 78, u * 1.7, { reifen: 'tinte', felge: 'gold', speichen: 10, dick: .14 }); }, { dreh: sin(u * 2.6) * .04 });
    for (const [x, y, s] of [[640, 210, 1], [716, 150, .7]]) K.wort('Wäh!', x, y + sin(u * 8 + s) * 6, 64 * s, 'rot', { a: sin(u * 5 + s * 3) > -.4 ? 1 : .25 });
  },
  // ---------- Wellpappe ----------
  hut(K, u, v) {
    K.grund('#D9CDB8', '#F1EADB', 740, '#7A4A32'); K.boden(M, 800, 330); K.bei(M, v ? 540 : 520, () => {
      K.oval(0, 178, 340, 70, 'tinte', { weite: 26 }); if (!v) { K.form('M-206 170C-190 40 -200 -110 -224 -236H224C200 -110 190 40 206 170C120 214 -120 214 -206 170Z', '#25272E', { weite: 34 }).oval(0, -236, 224, 46, '#3A3D47', { weite: 12 }).form('M-208 100C-120 142 120 142 208 100L206 170C120 214 -120 214 -206 170Z', 'rot', { weite: 12 }).linie('M-150 -190C-134 -60 -140 60 -150 90', 'rgba(255,255,255,.22)', 20); return; }
      K.form('M-224 -236H224C200 -110 190 40 206 170C120 214 -120 214 -206 170C-190 40 -200 -110 -224 -236Z', '#C99B62', { weite: 8 }).oval(0, -236, 224, 46, '#25272E'); const o = weich(u, .1, .8);
      K.in('M-224 -236H224C200 -110 190 40 206 170C120 214 -120 214 -206 170C-190 40 -200 -110 -224 -236Z', () => { for (let i = -7; i < 8; i++) K.linie(`M${i * 32 - 10} -240C${i * 30 - 26} -100 ${i * 30 + 10} 40 ${i * 30} 210`, i % 2 ? '#A97B42' : '#E6C08B', 17, { a: o }); });
      K.linie('M-224 -236C-200 -110 -190 40 -206 170', '#25272E', 34).linie('M224 -236C200 -110 190 40 206 170', '#25272E', 34); K.linie('M-340 178A340 70 0 0 0 340 178', 'tinte', 26);
    }, { dreh: v ? 0 : sin(u * 1.7) * .05, mass: v ? 1.1 : 1 });
  },
  flaschen(K, u) {
    K.grund('#BCD2C4', '#E8EFE4', 726, '#8A5F40'); K.boden(M, 800, 300); [[270, 'gruen', 0], [500, '#8A3F2A', .35], [700, 'himmel', .7]].forEach(([x, f, d], i) => K.bei(x, 560, () => {
      K.form('M-34 -330H34V-230C34 -190 78 -170 78 -110V190C78 214 62 226 40 226H-40C-62 226 -78 214 -78 190V-110C-78 -170 -34 -190 -34 -230Z', f, { weite: 24 }).kasten(-38, -352, 76, 46, 8, 'creme').linie([[-48, -90], [-48, 160]], 'rgba(255,255,255,.4)', 12);
      const p = weich(u, .2 + d, .6); if (p > 0) { const h = 300 * p; K.kasten(-96, 226 - h, 192, h, 6, '#C99B62', { weite: 16 }); for (let k = 0; k * 21 < 184 * 1; k++) K.linie([[-84 + k * 21, 232 - h + 8], [-84 + k * 21, 218]], k % 2 ? '#A97B42' : '#E2BC86', 9, { kappe: 'butt' }); }
    }, { dreh: sin(u * 1.5 + i) * .015, mass: .98 }));
  },
  karton(K, u, v) {
    K.grund('#C7D6DE', '#EEF1EA', 716, '#9A7A58'); const P = '#CFA268', D = '#B58546', L = '#E0BC87';
    if (!v) { K.kasten(110, 60, 690, 150, 14, 'stahld').kasten(150, 190, 610, 34, 4, 'stahl'); const s = clamp(sin(u * 4) * 1.4, 0, 1), y = 236 + s * 74; K.boden(M, 760, 340, 40, .25); K.bei(M, 560, () => { K.form('M-300 -92H300V92H-300Z', P, { weite: 16 }); for (const x of [-286, -136, 14, 164]) K.kasten(x, -190, 122, 104, 6, L, { weite: 10 }).kasten(x, 86, 122, 104, 6, D, { weite: 10 }); for (const x of [-150, 0, 150]) K.linie([[x, -90], [x, 90]], '#8A5F2C', 5, { strich: [14, 12] }); }); for (const x of [-150, 0, 150]) K.vieleck([[M + x - 20, y - 60], [M + x + 20, y - 60], [M + x + 20, y + 10], [M + x, y + 44], [M + x - 20, y + 10]], '#E6EBEF', { weite: 5 }); if (s > .8) K.wort('Ratsch!', 700, 330, 62, 'rot'); return; }
    const p = weich(u, .5, .8); K.boden(M, 800, 320); K.bei(M, 520, () => {
      K.form('M-260 -110L-20 -30V270L-260 178Z', D, { weite: 18 }).form('M-20 -30L262 -118V172L-20 270Z', P, { weite: 18 }).form('M-260 -110L22 -196L262 -118L-20 -30Z', '#8A5F2C', { flach: true });
      const klappe = ([x0, y0], [x1, y1], offen, zu) => { const dx = lerp(offen[0], zu[0], p), dy = lerp(offen[1], zu[1], p); K.form(`M${x0} ${y0}L${x1} ${y1}L${x1 + dx} ${y1 + dy}L${x0 + dx} ${y0 + dy}Z`, L, { weite: 12 }); };
      klappe([22, -196], [262, -118], [46, -122], [-141, 43]); klappe([-260, -110], [-20, -30], [26, -118], [141, -43]);
      if (p > .97) K.linie([[-119, -153], [121, -74]], '#C98F45', 32, { kappe: 'butt' }).linie([[121, -74], [121, -10]], '#B87C34', 32, { kappe: 'butt' });
      K.bei(134, 90, () => K.kasten(-56, -40, 112, 80, 4, 'weiss', { flach: true }).linie([[-40, -14], [40, -14]], 'tinte', 9).linie([[-40, 12], [16, 12]], 'tinte', 9), { dreh: -.3 });
    });
  },
  // ---------- QR-Code ----------
  gobrett(K, u, v) {
    K.grund('#BFD3C2', '#E9F0E4'); const s = 84, x0 = M - 4 * s, y0 = M - 4 * s, z = wuerfel(12), steine = []; for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) if (z() < .56) steine.push([x, y, z() < .54, z()]);
    K.boden(M, 840, 380, 40, .3).kasten(x0 - 66, y0 - 66, 8 * s + 132, 8 * s + 132, 16, '#E2B36B', { weite: 26 }); for (let i = 0; i < 9; i++) K.linie([[x0, y0 + i * s], [x0 + 8 * s, y0 + i * s]], '#6B4522', 4).linie([[x0 + i * s, y0], [x0 + i * s, y0 + 8 * s]], '#6B4522', 4); for (const [x, y] of [[2, 2], [6, 2], [4, 4], [2, 6], [6, 6]]) K.kreis(x0 + x * s, y0 + y * s, 8, '#6B4522', { flach: true });
    const eck = v ? weich(u, .3, .8) : 0; steine.forEach(([x, y, w, ab]) => { const p = v ? 1 : auf(u, ab * 1.5, .3); if (p <= 0) return; const r = 37 * p; if (eck > 0) K.kasten(x0 + x * s - lerp(r, s / 2 + .5, eck), y0 + y * s - lerp(r, s / 2 + .5, eck), 2 * lerp(r, s / 2 + .5, eck), 2 * lerp(r, s / 2 + .5, eck), lerp(r, 0, eck), w ? 'tinte' : 'weiss', { flach: eck > .5, umriss: eck > .5 ? null : undefined }); else K.kreis(x0 + x * s, y0 + y * s, r, w ? 'tinte' : 'weiss', { weite: 12 }).oval(x0 + x * s - 11, y0 + y * s - 13, 10, 6, w ? 'rgba(255,255,255,.4)' : 'rgba(255,255,255,.95)', { flach: true }); });
  },
  qrcode(K, u, v) {
    K.grund('#D7CCE6', '#F0EBF5'); const s = 30, x0 = M - 10.5 * s - 14, y0 = 440 - 10.5 * s, lauf = v ? 1 : clamp(u / 1.1); K.boden(M, 838, 320, 34, .22).kasten(x0 - 44, y0 - 44, 21 * s + 88, 21 * s + 88, 22, 'weiss', { weite: 14 });
    muster(K, x0, y0, s, (x, y) => (x + y) / 40 < lauf); const puls = [0, 1, 2].map((i) => 1 + .07 * Math.max(0, sin(u * 5 - i * 1.3)) * (v ? 1 : 0)); [[0, 0], [14, 0], [0, 14]].forEach(([x, y], i) => K.bei(x0 + (x + 3.5) * s, y0 + (y + 3.5) * s, () => sucher(K, -3.5 * s, -3.5 * s, s, v ? '#B83A0B' : 'tinte'), { mass: puls[i] }));
    if (v) for (const [x, y] of [[0, 0], [14, 0], [0, 14]]) K.kreis(x0 + (x + 3.5) * s, y0 + (y + 3.5) * s, 5.4 * s, null, { umriss: ['rgba(184,58,11,.75)', 9] }); else { const y = y0 - 20 + ((u * 420) % (21 * s + 40)); K.linie([[x0 - 30, y], [x0 + 21 * s + 30, y]], 'rgba(235,50,35,.8)', 8); }
  }
};
