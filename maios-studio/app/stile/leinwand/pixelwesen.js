// Weitere Gegner für das Pixel-Spiel, damit es zu jedem Produkt mindestens zwei gibt. Bildchen von 112 × 112 Punkten wie in pixelgegner.js.
import { F, LEER, Flaeche, reihe, kugel, punkt, zufall, eng, schrift } from '/Marketing/cgi/spot/lib/pixel/pixel.js';
import { GB, MI, augen, maul, wackel } from '/studio/leinwand/pixelgegner.js';

const T = F.tinte, TAU = Math.PI * 2, OR = reihe('orange', 1, 5), GOLD = reihe('gold', 0, 4), BL = reihe('blau', 0, 4), GR = reihe('gruen', 0, 4), HOLZ = reihe('holz', 0, 5), PET = reihe('petrol', 0, 5), GRAU = reihe('grau', 1, 4);
const neu = () => new Flaeche(GB, GB), cos = Math.cos, sin = Math.sin;
/** Etwas für sich malen, mit Tintenlinie versehen und auflegen. */
const lage = (f, male) => { const g = neu(); male(g); g.umriss(T, true); f.setze(g, 0, 0); };
/** Wabbeliger Körper mit welligem Rand und Kugellicht. */
function masse(f, x, y, rx, ry, S, t, { wellen = 5, hub = 3 } = {}) {
  const farbe = kugel(S, { ly: -.7, raster: 1 });
  for (let b = 0; b < GB; b++) for (let a = 0; a < GB; a++) { const nx = (a - x) / rx, ny = (b - y) / ry, w = Math.atan2(ny, nx), rand = 1 + (sin(w * wellen + t * 2.2) * hub + sin(w * (wellen * 2 - 1) - t * 1.7) * hub * .5) / rx; if (Math.hypot(nx, ny) < rand) f.px(a, b, farbe(nx / rand, ny / rand, a, b)); }
}
const beine = (f, x, y, ab, c, t) => { for (const s of [-1, 1]) { const h = Math.max(0, sin(t * 6 + s)) * 2; f.linie(x + s * ab, y, x + s * (ab + 2), y + 12 - h, T, 8); f.linie(x + s * ab, y, x + s * (ab + 2), y + 11 - h, c, 5); f.oval(x + s * (ab + 5), y + 13 - h, 8, 4, T); } };
const arme = (f, x, y, ab, c, t, hoch = 14) => { for (const s of [-1, 1]) { const P = [[x + s * ab, y], [x + s * (ab + 14), y + 10], [x + s * (ab + 13), y - hoch + wackel(t, s, 5)]]; f.bogen(P, T, 8); f.bogen(P, c, 5); f.scheibe(P[2][0], P[2][1] - 2, 6, T); f.scheibe(P[2][0], P[2][1] - 2, 4, c); } };
const tropfen = (f, x, y, r, c) => { f.form([[x, y - r * 2.1], [x + r * .9, y - r * .3], [x - r * .9, y - r * .3]], c); f.scheibe(x, y, r, c); };

/** Etwas Grünes klemmt zwischen zwei Zähnen; art mais: ein Stück Popcorn. */
function rest({ t = 0, zu, art }) {
  const f = neu();
  for (const s of [-1, 1]) lage(f, (g) => { const m = MI + s * 30; g.form([[m - 24, 108], [m - 26, 66], [m - 20, 44], [m, 38], [m + 20, 44], [m + 26, 66], [m + 24, 108]], (x, y) => (y > 98 ? F.wange : x - m < -14 ? F.weiss : punkt(x, y) < (x - m + 4) / 40 ? F.linie : F.papier)); });
  f.kasten(0, 98, GB, 14, (x, y, i, j) => (j === 0 ? T : j < 3 ? F.rosa : F.wange));
  if (art === 'mais') {
    lage(f, (g) => { for (const [x, y, r] of [[-17, 34, 15], [16, 32, 16], [0, 20, 16], [-10, 54, 14], [12, 55, 14]]) g.oval(MI + x + wackel(t, x, 1), y, r, r, kugel([GOLD[2], GOLD[4], F.papier, F.weiss], { ly: -.8, raster: 1 })); });
    for (const [x, y] of [[-24, 24], [22, 44], [-4, 10]]) f.oval(MI + x, y, 4, 3, GOLD[2]);
    augen(f, MI, 36, 11, 8, { t, zu }); maul(f, MI, 54, 11, 7, { innen: GOLD[0] });
    return f;
  }
  lage(f, (g) => masse(g, MI, 40, 25, 33, [GR[1], GR[2], GR[3], GR[4]], t, { wellen: 7, hub: 4 }));
  f.linie(MI, 60, MI + 2, 12, GR[1], 2); for (const [y, l] of [[22, 9], [66, 10]]) { f.linie(MI + 1, y + 6, MI - l, y, GR[1]); f.linie(MI + 1, y + 6, MI + l + 2, y, GR[1]); }
  augen(f, MI, 38, 11, 8, { t, zu }); maul(f, MI, 54, 11, 7, { innen: GR[0] });
  return f;
}
/** Dickes Seil, das sich verknotet hat. */
function knoten({ t = 0, zu, faden }) {
  const f = neu(), [d, h] = faden ? [BL[1], BL[3]] : [F.rot1, F.rot2], w = (i) => wackel(t, i, 2.5);
  const auf = (P, u) => [0, 1].map((k) => (1 - u) ** 3 * P[0][k] + 3 * (1 - u) ** 2 * u * P[1][k] + 3 * (1 - u) * u * u * P[2][k] + u ** 3 * P[3][k]);
  const seil = (P) => lage(f, (g) => { g.bogen(P, h, 15, 40); for (let i = 1; i < 26; i++) { const [x, y] = auf(P, i / 26), [a, b] = auf(P, i / 26 + .02), l = Math.hypot(a - x, b - y) || 1, ux = (a - x) / l, uy = (b - y) / l; g.linie(x - uy * 6 - ux * 3, y + ux * 6 - uy * 3, x + uy * 6 + ux * 3, y - ux * 6 + uy * 3, d, 2); } });
  seil([[6, 100 + w(1)], [2, 40], [60, -6], [96, 40]]); seil([[106, 98 + w(2)], [112, 36], [40, -8], [16, 42]]); seil([[96, 40], [104, 84], [40, 108], [22, 74]]); seil([[16, 42], [6, 80], [74, 106], [90, 72]]);
  f.oval(MI, 54, 27, 17, T); f.oval(MI, 54, 25, 15, F.schatten); augen(f, MI, 52, 12, 9, { t, zu, c: F.sOrange3 });
  for (const [x, y, s] of [[10, 16, 1], [98, 14, -1]]) if (Math.floor(t * 6 + x) % 3) for (const [q, c] of [[4, T], [2, F.sGelb]]) { f.linie(x, y, x + 6 * s, y + 5, c, q); f.linie(x + 6 * s, y + 5, x + 1 * s, y + 9, c, q); f.linie(x + 1 * s, y + 9, x + 8 * s, y + 16, c, q); }
  return f;
}
/** Goldener Block mit Fragezeichen. */
function frage({ t = 0, zu }) {
  const f = neu(), y = Math.round(16 - Math.abs(sin(t * 2.6)) * 5);
  beine(f, MI, y + 78, 16, GOLD[1], t); arme(f, MI, y + 40, 38, GOLD[2], t);
  f.kasten(18, y, 76, 80, T); f.kasten(20, y + 2, 72, 76, (a, b, i, j) => (i < 4 || j < 4 ? GOLD[4] : i > 67 || j > 71 ? GOLD[0] : punkt(a, b) < (j - 22) / 84 ? GOLD[2] : GOLD[3])); for (const [a, b] of [[27, 8], [82, 8], [27, 69], [82, 69]]) { f.kasten(a, y + b, 4, 4, GOLD[0]); f.px(a, y + b, F.weiss); }
  schrift(f, '?', MI, y + 38, F.sWeiss, { gross: 4, mitte: true, kontur: T, dick: 2, fall: 2, deko: true }); augen(f, MI, y + 24, 15, 8, { t, zu, c: F.sWeiss });
  return f;
}
/** Haarkugel: Wildwuchs mit Kamm oder pitschnass. */
function fell({ t = 0, zu, nass }) {
  const f = neu(), S = nass ? [F.haar1, F.haar2, F.haar3, F.haar4] : [F.haar0, F.haar1, F.haar2, F.haar3];
  f.oval(MI, 56, 34, 33, S[1]);
  for (let i = 0; i < 260; i++) { const a = zufall(i, 1) * TAU, r = 12 + zufall(i, 2) * 25, l = (nass ? 14 : 9) + zufall(i, 3) * 9, x = MI + cos(a) * r, y = 54 + sin(a) * r * .95, w = nass ? 1.57 + (x - MI) * .012 + sin(t * 2 + i) * .06 : a + sin(t * 2 + i) * .2 + (zufall(i, 4) - .5) * .8; f.linie(x, y, x + cos(w) * l, y + sin(w) * l, S[Math.min(3, Math.floor(zufall(i, 5) * 3) + (y < 46 ? 1 : 0))], 3); }
  if (!nass) lage(f, (g) => { g.kasten(64, 5, 34, 7, OR[2]); g.kasten(64, 5, 34, 2, OR[4]); for (let i = 0; i < 7; i++) g.kasten(65 + i * 5, 12, 2, 13, OR[2]); });
  f.umriss(T, true); augen(f, MI, 54, 14, 9, { t, zu }); maul(f, MI, 74, 14, 8, { innen: F.schatten });
  if (nass) for (let i = 0; i < 6; i++) { const p = (t * .9 + i / 6) % 1, x = 18 + i * 15; tropfen(f, x, 88 + p * 22, 4, T); tropfen(f, x, 88 + p * 22, 2.6, F.sTv1); }
  return f;
}
function sonne({ t = 0, zu }) {
  const f = neu();
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * .5, r = (i % 2 ? 45 : 52) + sin(t * 5 + i) * 1.5; f.form([[MI + cos(a - .2) * 31, MI + sin(a - .2) * 31], [MI + cos(a) * r, MI + sin(a) * r], [MI + cos(a + .2) * 31, MI + sin(a + .2) * 31]], i % 2 ? GOLD[2] : F.rot2); }
  f.oval(MI, MI, 33, 33, F.rot2); f.umriss(T, true); f.oval(MI, MI, 32, 32, kugel([F.rot2, GOLD[2], GOLD[3], GOLD[3], GOLD[4]], { raster: 1 }));
  augen(f, MI, 51, 13, 9, { t, zu, c: F.sWeiss }); maul(f, MI, 71, 15, 10, { innen: F.rot1 }); for (const s of [-1, 1]) f.oval(MI + s * 24, 66, 4, 3, F.rot2);
  return f;
}
function kartoffeln({ t = 0, zu }) {
  const f = neu(), S = [HOLZ[2], HOLZ[3], HOLZ[4], HOLZ[5]];
  [[24, 88, 22, 16], [88, 89, 22, 16], [56, 92, 24, 16], [36, 64, 25, 17], [78, 64, 24, 17], [MI, 36, 31, 24]].forEach(([x, y, a, b], i) => { const w = i === 5 ? wackel(t, 5, 2) : 0; lage(f, (g) => g.oval(x + w, y, a, b, kugel(S, { ly: -.7, raster: 1 }))); for (let n = 0; n < 4; n++) { const q = zufall(i, n) * TAU, r = .4 + zufall(n, i) * .35; f.oval(x + w + cos(q) * a * r, y + sin(q) * b * r, 2, 1, HOLZ[1]); } });
  augen(f, MI + wackel(t, 5, 2), 32, 12, 8, { t, zu }); maul(f, MI + wackel(t, 5, 2), 48, 13, 7, { innen: HOLZ[0] });
  for (let i = 0; i < 3; i++) { const x = 20 + i * 36; f.linie(x, 50 - i % 2 * 30, x + 3, 44 - i % 2 * 30, GR[3], 2); }
  return f;
}
/** Die Dunkelheit selbst: ein Umhang mit leuchtenden Augen. */
function schatten({ t = 0, zu }) {
  const f = neu();
  for (let y = 8; y < 108; y++) { const b = y < 52 ? 40 * Math.sqrt(Math.max(0, 1 - ((52 - y) / 44) ** 2)) : 40 + sin(y * .15 + t * 3) * 3; for (let x = 0; x < GB; x++) if (Math.abs(x - MI) < b && y < 95 + sin(x * .24 + t * 4) * 8) f.px(x, y, punkt(x, y) < (y - 4) / 80 ? F.sDunkel : F.sNacht2); }
  f.umriss(F.sBlau, true);
  for (const s of [-1, 1]) { const P = [[MI + s * 36, 58], [MI + s * 52, 66], [MI + s * 47, 40 + wackel(t, s, 6)]]; f.bogen(P, F.sNacht2, 7); for (let i = -1; i < 2; i++) f.linie(P[2][0], P[2][1], P[2][0] + s * 2 + i * 5, P[2][1] - 8, F.sNacht2, 2); }
  augen(f, MI, 42, 16, 11, { t, zu, wut: .8 }); f.bogen([[MI - 20, 66], [MI, 84], [MI + 20, 66]], F.sGelb, 4); for (let i = -2; i < 3; i++) f.linie(MI + i * 7, 70, MI + i * 7, 78, F.sDunkel, 2);
  for (const [x, y, n] of [[14, 20, 0], [96, 14, 1], [104, 82, 2], [6, 88, 3]]) if (Math.floor(t * 3 + n) % 3) { f.linie(x - 2, y, x + 2, y, F.sMond); f.linie(x, y - 2, x, y + 2, F.sMond); }
  return f;
}
/** Kochender Tropfen; farbe blau: kalt, tropft aus dem Rohr. */
function heiss({ t = 0, zu, farbe }) {
  const f = neu(), blau = farbe === 'blau', k = 1 + sin(t * 5) * .02, S = kugel(blau ? [BL[1], BL[2], BL[3], BL[3], BL[4]] : [F.rot1, F.rot2, F.rot2, GOLD[2], GOLD[3]], { raster: 1 });
  f.form([[MI + wackel(t, 2, 3), 4], [MI + 32 * k, 54], [MI - 32 * k, 54]], F.rot2); f.oval(MI, 68, 37 * k, 36, F.rot2); f.umriss(T, true);
  for (let y = 0; y < GB; y++) for (let x = 0; x < GB; x++) if (f.an(x, y) === F.rot2) f.px(x, y, S((x - MI) / 38, eng((y - 68) / 38, -1, 1), x, y));
  for (let i = 0; i < 7; i++) { const p = (t * .8 + i / 7) % 1; f.scheibe(MI - 24 + i * 8 + sin(t * 4 + i) * 2, 100 - p * 44, 2 + p * 2.4, i % 2 ? F.sCreme : blau ? BL[4] : GOLD[3]); }
  augen(f, MI, 62, 14, 9, { t, zu }); maul(f, MI, 82, 16, 10, { innen: blau ? BL[0] : F.rot1 });
  if (blau) for (const [x, a] of [[14, 0], [98, .5]]) { const q = (t * .9 + a) % 1; tropfen(f, x, 18 + q * 80, 6, T); tropfen(f, x, 18 + q * 80, 4, BL[3]); f.px(x - 1, 17 + q * 80, F.weiss); }
  else for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const x = MI + s * (42 + i * 9), y = 44 - i * 6; f.bogen([[x, y + 14], [x + 5, y + 6], [x - 5, y - 4], [x + sin(t * 4 + i) * 3, y - 14]], T, 5); f.bogen([[x, y + 14], [x + 5, y + 6], [x - 5, y - 4], [x + sin(t * 4 + i) * 3, y - 14]], F.weiss, 3); }
  return f;
}
/** Matsch, Kakao, Teig, Moos oder Staub: dieselbe Masse in anderer Farbe. */
function matsch({ t = 0, zu, art }) {
  const f = neu(), S = { teig: [HOLZ[4], HOLZ[5], F.papier2, F.weiss], moos: [GR[0], GR[1], GR[2], GR[3]], staub: [F.schatten, F.grau1, F.grau2, F.grau3] }[art] || [HOLZ[0], HOLZ[1], HOLZ[2], HOLZ[3]];
  for (const [x, y, r] of [[10, 40, 5], [102, 34, 4], [14, 94, 6], [100, 92, 5], [6, 70, 3], [90, 14, 3]]) f.oval(x + wackel(t, x, 1), y, r, r * .8, S[1]);
  for (const [x, l] of [[30, 12], [50, 18], [70, 10], [82, 16]]) { const q = l + wackel(t, x, 3); f.kasten(x - 3, 84, 8, q, S[1]); f.oval(x + .5, 84 + q, 5, 5, S[1]); }
  masse(f, MI, 58, 40, 34, S, t, { wellen: 6, hub: 5 }); f.umriss(T, true);
  if (!art) { f.form([[72, 26], [86, 18], [84, 32], [76, 36]], GR[2]); f.linie(74, 34, 85, 20, GR[1]); for (const [x, y] of [[30, 72], [84, 66], [40, 34]]) { f.scheibe(x, y, 3, T); f.scheibe(x, y, 2, F.grau3); } }
  if (art === 'moos') for (const [x, y] of [[34, 34], [80, 40], [28, 66], [86, 70], [60, 26]]) { f.scheibe(x, y, 2, GR[4]); f.linie(x, y, x, y + 5, GR[1]); }
  if (art === 'teig') for (const [x, y] of [[30, 66], [84, 62], [48, 32], [70, 34]]) f.oval(x, y, 4, 3, HOLZ[5]);
  augen(f, MI, 52, 14, 9, { t, zu }); maul(f, MI, 73, 17, 11, { innen: art === 'teig' ? HOLZ[2] : F.schatten });
  return f;
}
function schraube({ t = 0, zu }) {
  const f = neu(), w = wackel(t, 1, 3);
  lage(f, (g) => { g.form([[42, 50], [70, 50], [68, 84], [MI + w, 109], [44, 84]], (x, y) => { const q = (y * 1 + x * .35) % 9; return q < 3 ? F.grau2 : x < 50 ? F.linie : F.grau4; }); });
  lage(f, (g) => g.oval(MI, 36, 41, 27, kugel(GRAU.concat(F.linie), { ly: -.8, raster: 1 }))); f.oval(MI, 18, 22, 6, T); f.oval(MI, 18, 20, 4, F.grau2); f.linie(MI - 14, 18, MI + 14, 18, T, 4);
  arme(f, MI, 62, 14, F.grau4, t); augen(f, MI, 36, 15, 9, { t, zu }); maul(f, MI, 53, 11, 6, { innen: F.grau1 });
  return f;
}
function wand({ t = 0, zu, fliese }) {
  const f = neu(), y0 = 14 - Math.round(Math.abs(sin(t * 2)) * 2), H = fliese ? 18 : 12, W = fliese ? 20 : 20;
  beine(f, MI, y0 + 82, 22, F.putz1, t); arme(f, MI, y0 + 46, 36, fliese ? PET[3] : OR[1], t);
  f.kasten(17, y0, 78, 84, (x, y, i, j) => { const r = Math.floor(j / H), a = i + (fliese ? 0 : (r % 2) * 10), k = Math.floor(a / W); if ((r === 0 && (k === 0 || k === (fliese ? 3 : 2))) || (r === Math.floor(83 / H) && k === (fliese ? 0 : 4))) return LEER; return j % H > H - 3 || a % W > W - 3 ? (fliese ? F.papier : F.putz2) : fliese ? (j % H < 2 || a % W < 2 ? PET[5] : zufall(k, r) > .7 ? PET[3] : PET[4]) : j % H === 0 ? OR[3] : zufall(k, r) > .65 ? OR[1] : OR[2]; });
  f.umriss(T, true); for (const P of [[[26, 78], [34, 70], [31, 62], [38, 54]], [[86, 30], [78, 38], [82, 46]]]) for (let i = 0; i + 1 < P.length; i++) f.linie(P[i][0], y0 - 14 + P[i][1], P[i + 1][0], y0 - 14 + P[i + 1][1], T, 2);
  augen(f, MI, y0 + 34, 16, 10, { t, zu }); maul(f, MI, y0 + 58, 20, 11, { innen: F.schatten });
  return f;
}
/** Der innere Schweinehund: Schlappohren, Rüssel, sehr müde. */
function schweinehund({ t = 0, zu }) {
  const f = neu(), S = [F.wange, F.rosa, F.rosa, F.haut4], a = Math.max(0, sin(t * 1.6)) * 2;
  lage(f, (g) => g.oval(MI, 90, 47, 18, kugel(S, { raster: 1 }))); for (const x of [26, 82]) lage(f, (g) => g.oval(x, 104, 12, 6, F.rosa));
  f.bogen([[101, 84], [112, 70], [100, 66], [108, 58]], T, 5); f.bogen([[101, 84], [112, 70], [100, 66], [108, 58]], F.rosa, 3);
  lage(f, (g) => g.oval(MI, 50, 37, 33, kugel(S, { ly: -.7, raster: 1 })));
  for (const s of [-1, 1]) lage(f, (g) => g.form([[MI + s * 20, 22], [MI + s * 38, 26], [MI + s * 50, 50 + a], [MI + s * 47, 74 + a], [MI + s * 35, 66 + a], [MI + s * 32, 44]], (x, y) => (punkt(x, y) < (y - 24) / 60 ? HOLZ[2] : HOLZ[3])));
  augen(f, MI, 44, 14, 9, { t, zu, muede: F.rosa, c: F.sWeiss });
  f.form([[MI + 3, 74], [MI + 17, 72], [MI + 16, 88 + a], [MI + 6, 88 + a]], T); f.form([[MI + 5, 74], [MI + 15, 73], [MI + 14, 86 + a], [MI + 8, 86 + a]], F.rot2);
  lage(f, (g) => g.oval(MI, 66, 19, 12, kugel([F.wange, F.rosa, F.haut4], { raster: 1 }))); for (const s of [-1, 1]) f.oval(MI + s * 7, 66, 3, 4, F.rot1);
  return f;
}
/** Wackeliger Turm: art flaschen (Bad), glaeser (Küche), tisch (Schreibtisch), geraete. */
function stapel({ t = 0, zu, art = 'glaeser' }) {
  const f = neu(), FA = [[PET[1], PET[3], PET[5]], [OR[1], OR[3], F.orange5], [GOLD[1], GOLD[3], GOLD[4]], [GR[1], GR[3], GR[4]]];
  let y = 108; [[66, 22], [52, 24], [60, 20], [46, 28]].forEach(([b, h], i) => {
    const x = Math.round(MI + sin(t * 2.2 + i * .5) * i * 2.4), [d, m, l] = FA[i], buch = art === 'tisch' && i < 3;
    lage(f, (g) => {
      if (buch) { g.kasten(x - b / 2, y - h, b, h, (a, c, p, q) => (q < 3 || q > h - 4 || p < 6 ? m : q % 3 ? F.papier : F.linie)); g.kasten(x - b / 2, y - h, b, 1, l); return; }
      g.kasten(x - b / 2, y - h + 5, b, h - 5, (a, c, p) => (p < 4 ? l : p > b - 7 ? d : m)); g.kasten(x - b * .32, y - h, b * .64, 5, (a, c, p) => (p < 3 ? F.weiss : F.grau4)); if (i < 3) g.kasten(x - b * .3, y - h + 10, b * .6, h - 16, F.papier);
    });
    y -= h; if (i === 3) { augen(f, x, y + 13, 10, 8, { t, zu }); maul(f, x, y + 23, 9, 4, { innen: F.schatten }); }
  });
  if (art !== 'tisch') for (const s of [-1, 1]) { const q = (t * .7 + (s + 1) / 4) % 1; f.linie(MI + s * (42 + q * 4), 26, MI + s * (47 + q * 4), 20, T, 3); }
  else for (let i = 0; i < 3; i++) { const p = (t * .4 + i / 3) % 1, x = 12 + i * 40 + sin(p * 8) * 5, z = 14 + p * 70; lage(f, (g) => g.form([[x - 6, z - 5], [x + 6, z - 7], [x + 7, z + 5], [x - 5, z + 7]], F.sGelb)); }
  return f;
}
const INDERHAND = {
  lolli: (f, x, y, t) => { f.linie(x, y + 44, x, y + 10, T, 5); f.linie(x, y + 44, x, y + 10, F.weiss, 2); f.scheibe(x, y, 13, T); f.scheibe(x, y, 11, (nx, ny) => ((Math.atan2(ny, nx) + Math.hypot(nx, ny) * 6 + t * 2 + 20) % (TAU / 3) < 1 ? F.weiss : F.rot2)); },
  pommes: (f, x, y) => { for (let i = 0; i < 6; i++) { const h = 14 + zufall(i, 3) * 10; f.kasten(x - 13 + i * 4, y + 8 - h, 6, h + 6, T); f.kasten(x - 12 + i * 4, y + 9 - h, 4, h + 4, i % 2 ? GOLD[3] : GOLD[4]); } f.form([[x - 14, y + 6], [x + 14, y + 6], [x + 10, y + 34], [x - 10, y + 34]], T); f.form([[x - 12, y + 8], [x + 12, y + 8], [x + 8, y + 32], [x - 8, y + 32]], (a) => (Math.floor((a - x + 30) / 5) % 2 ? F.rot2 : F.weiss)); },
  tasse: (f, x, y) => { f.bogen([[x - 9, y + 8], [x - 24, y + 6], [x - 22, y + 24], [x - 9, y + 24]], T, 6); f.bogen([[x - 9, y + 8], [x - 24, y + 6], [x - 22, y + 24], [x - 9, y + 24]], F.papier, 3); f.kasten(x - 11, y, 23, 32, T); f.kasten(x - 10, y + 1, 21, 30, (a, b, i) => (i < 4 ? F.weiss : i > 16 ? F.linie : F.papier)); f.kasten(x - 9, y + 2, 19, 5, F.schatten); },
  riegel: (f, x, y) => { f.kasten(x - 11, y - 4, 23, 40, T); f.kasten(x - 10, y - 3, 21, 16, (a, b, i, j) => (i % 7 === 6 || j % 6 === 5 ? HOLZ[0] : HOLZ[1])); f.form([[x - 11, y + 12], [x - 5, y + 8], [x, y + 13], [x + 6, y + 8], [x + 11, y + 12], [x + 10, y + 35], [x - 10, y + 35]], T); f.form([[x - 10, y + 14], [x - 5, y + 10], [x, y + 15], [x + 6, y + 10], [x + 10, y + 14], [x + 9, y + 34], [x - 9, y + 34]], (a, b) => (b > y + 20 && b < y + 28 ? F.weiss : F.rot2)); },
  tuete: (f, x, y) => { f.form([[x - 15, y - 10], [x + 15, y - 10], [x + 13, y + 8], [x + 15, y + 34], [x - 15, y + 34], [x - 13, y + 8]], T); f.form([[x - 13, y - 8], [x + 13, y - 8], [x + 11, y + 8], [x + 13, y + 32], [x - 13, y + 32], [x - 11, y + 8]], (a, b) => (b < y - 4 || b > y + 28 ? F.orange5 : a < x - 7 ? F.orange4 : OR[2])); f.oval(x, y + 12, 8, 7, F.weiss); f.oval(x, y + 12, 5, 4, GOLD[3]); }
};
/** Großer Mund, der etwas will. */
function hunger({ t = 0, zu, laut, ding = 'lolli' }) {
  const f = neu(), auf = 13 + Math.abs(sin(t * 2.6)) * 11, S = laut ? [BL[0], BL[1], BL[2], BL[3]] : [F.rot1, F.wange, F.rosa, F.haut4];
  masse(f, MI, 58, 42, 42, S, t, { wellen: 4, hub: 2 }); f.umriss(T, true); beine(f, MI, 92, 18, S[1], t);
  augen(f, MI, 32, 15, 10, { t, zu, wut: laut ? 1 : 0 }); f.oval(MI, 70, 30, auf + 2, T); f.oval(MI, 70, 28, auf, F.rot1); f.oval(MI, 70 + auf * .55, 16, auf * .4, F.wange);
  for (let i = -2; i < 3; i++) { const x = MI + i * 10, h = Math.sqrt(1 - (i * 10 / 30) ** 2) * auf; f.form([[x - 4, 70 - h], [x + 4, 70 - h], [x, 70 - h + 8]], F.weiss); }
  if (laut) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const p = (t * 1.6 + i / 3) % 1; f.bogen([[MI + s * (38 + p * 14), 52 - p * 10], [MI + s * (46 + p * 16), 68], [MI + s * (38 + p * 14), 86 + p * 10]], F.sWeiss, 2); }
  else { const y = 30 + wackel(t, 3, 2); INDERHAND[ding](f, 95, y, t); f.scheibe(95, y + 38, 7, T); f.scheibe(95, y + 38, 5, S[2]); }
  return f;
}
/** Handy, das nicht liegen bleibt; mit kabel hängt es an der Leine. */
function telefon({ t = 0, zu, kabel }) {
  const f = neu(), w = sin(t * 2.8) * .28 - .12, R = (x, y) => [MI + x * cos(w) - y * sin(w), 54 + x * sin(w) + y * cos(w)], kante = (b, h) => [R(-b, -h), R(b, -h), R(b, h), R(-b, h)];
  if (kabel) { const [x, y] = R(0, 44); for (const [d, c] of [[7, T], [4, F.papier]]) f.bogen([[x, y], [x + 4, 112], [98, 112], [106, 84]], c, d); }
  f.form(kante(28, 47), T); f.form(kante(26, 45), (x, y) => (x < MI - 14 ? F.grau4 : F.grau2)); f.form(kante(22, 37), F.sNacht2); f.form(kante(21, 36), (x, y) => (punkt(x, y) < (y - 16) / 80 ? F.sPetrol3 : F.sTv1));
  const [ax, ay] = R(0, -10), [mx, my] = R(0, 14); augen(f, ax, ay, 10, 8, { t, zu, c: F.sWeiss }); maul(f, mx, my, 12, 9, { innen: F.sNacht }); const [kx, ky] = R(0, -41); f.kasten(kx - 4, ky, 9, 2, T);
  for (let i = 0; i < 3; i++) { const p = (t * 1.5 + i / 3) % 1; f.linie(4 + i * 3, 26 + i * 24, 14 + i * 2 - p * 5, 26 + i * 24, F.sWeiss, 2); }
  return f;
}
/** Wolke, die pustet; schnee: sie schneit; regen: es schüttet. */
function wind({ t = 0, zu, schnee, regen }) {
  const f = neu(), S = regen ? [F.grau1, F.grau2, F.grau3, F.grau4] : schnee ? [BL[3], BL[4], F.papier, F.weiss] : [BL[1], BL[2], BL[3], BL[4]], g = .5 + .5 * sin(t * 4), BA = [[64, 50, 33], [40, 58, 23], [90, 60, 19], [50, 36, 20], [80, 38, 20], [64, 68, 27]];
  for (const [x, y, r] of BA) f.oval(x, y + wackel(t, x, 1), r, r * .86, T); f.umriss(T, true); for (const [x, y, r] of BA) f.oval(x, y + wackel(t, x, 1), r - 1, (r - 1) * .86, kugel(S, { ly: -.8, raster: 1 })); f.oval(62, 54, 30, 22, S[2]);
  augen(f, 62, 46, 13, 8, { t, zu }); for (const s of [-1, 1]) f.oval(62 + s * 20, 62, 7 + g * 2, 6 + g * 2, F.rosa); f.oval(60, 67, 6, 5 + g * 2, T); f.oval(60, 67, 4, 3 + g * 2, F.rot1);
  if (schnee) for (let i = 0; i < 16; i++) { const p = (t * .6 + zufall(i, 1)) % 1, x = 18 + zufall(i, 2) * 80 + sin(p * 6 + i) * 4, y = 78 + p * 34; f.scheibe(x, y, 2, T); f.kasten(x - 1, y - 1, 2, 2, F.sWeiss); }
  else if (regen) for (let i = 0; i < 14; i++) { const p = (t * 1.7 + zufall(i, 1)) % 1, x = 14 + i * 6.6 - p * 6, y = 74 + p * 34; f.linie(x, y, x - 3, y + 8, T, 4); f.linie(x, y, x - 3, y + 8, F.sTv1, 2); }
  else for (let i = 0; i < 4; i++) { const p = (t * 1.3 + i / 4) % 1, x = 44 - p * 46, y = 70 + (i - 1.5) * 9; f.bogen([[x, y], [x - 9, y - 5], [x - 16, y + 5], [x - 25, y]], T, 4); f.bogen([[x, y], [x - 9, y - 5], [x - 16, y + 5], [x - 25, y]], F.sWeiss, 2); }
  return f;
}
/** Verschmierte Fensterscheibe. */
function scheibe({ t = 0, zu }) {
  const f = neu(), y0 = 8;
  f.kasten(10, y0, 92, 98, T); f.kasten(12, y0 + 2, 88, 94, (x, y, i, j) => (i < 3 || j < 3 ? F.weiss : i > 84 || j > 90 ? HOLZ[4] : HOLZ[5])); f.kasten(19, y0 + 9, 74, 80, T);
  f.kasten(20, y0 + 10, 72, 78, (x, y) => (punkt(x, y) < (y - y0) / 110 ? BL[3] : BL[4])); f.kasten(20, y0 + 10, 72, 78, (x, y) => { const q = sin((x + y * .7) * .16 + sin(y * .07 + t) * 1.5); return q > .35 && punkt(x, y) < q * .95 ? (q > .8 ? F.grau4 : F.linie) : null; });
  for (const [x, y] of [[32, 82], [78, 26], [82, 78]]) for (const [a, b] of [[0, 0], [-4, -6], [0, -8], [4, -6]]) f.oval(x + a, y0 + y + b, a || b ? 1.6 : 4, a || b ? 2 : 3, F.grau3);
  augen(f, MI, y0 + 42, 16, 10, { t, zu }); maul(f, MI, y0 + 66, 17, 9, { innen: F.grau1 }); for (const [x, l] of [[30, 12], [70, 16]]) { const q = l + wackel(t, x, 4); f.linie(x, y0 + 84, x, y0 + 84 + q, F.grau3, 2); }
  return f;
}
/** Stumpfe Klinge mit Scharten und Rost. */
function klinge({ t = 0, zu }) {
  const f = neu(), w = wackel(t, 1, 2);
  lage(f, (g) => { g.linie(MI, 74, MI + w, 108, OR[2], 13); g.linie(MI - 3, 74, MI + w - 3, 106, OR[4], 3); });
  lage(f, (g) => { g.form([[8, 24], [104, 24], [104, 70], [96, 74], [90, 68], [80, 76], [72, 68], [60, 74], [50, 67], [40, 76], [30, 68], [20, 75], [8, 70]], (x, y) => (y < 30 ? F.weiss : y > 62 ? F.grau3 : (x + y) % 19 < 3 ? F.weiss : punkt(x, y) < (y - 30) / 60 ? F.grau4 : F.linie)); });
  for (const [x, y, r] of [[16, 34, 5], [92, 58, 6], [84, 32, 3], [26, 60, 4]]) f.oval(x, y, r, r * .7, (nx, ny, a, b) => (punkt(a, b) < .7 ? OR[1] : OR[2]));
  augen(f, MI, 40, 17, 10, { t, zu, muede: F.linie, c: F.sWeiss }); f.bogen([[MI - 13, 62], [MI, 54], [MI + 13, 62]], T, 3);
  return f;
}
/** Laptop oder Bildschirm, der viel zu tief steht; haengt: der Film lädt. */
function rechner({ t = 0, zu, haengt }) {
  const f = neu(), h = Math.round(Math.abs(sin(t * 2)) * 3), y = 34 + h;
  f.kasten(12, y, 88, 56, T); f.kasten(14, y + 2, 84, 52, (a, b, i) => (i < 3 ? F.grau4 : F.grau2)); f.kasten(19, y + 6, 74, 42, F.sNacht2); f.kasten(20, y + 7, 72, 40, (a, b) => (punkt(a, b) < (b - y) / 60 ? F.sPetrol2 : F.sPetrol));
  f.form([[2, 104], [12, 90 + h], [100, 90 + h], [110, 104]], T); f.form([[5, 102], [14, 92 + h], [98, 92 + h], [107, 102]], (a, b) => ((a + b) % 7 < 5 && b % 4 < 3 ? F.grau4 : F.grau3));
  augen(f, MI, y + 20, 16, 9, { t, zu, muede: haengt ? undefined : F.sPetrol, c: F.sWeiss }); if (haengt) { const a = Math.floor(t * 8) % 8; for (let i = 0; i < 8; i++) { const q = i / 8 * TAU; f.kasten(MI + Math.round(cos(q) * 7) - 1, y + 38 + Math.round(sin(q) * 6), 3, 3, i === a ? F.sWeiss : F.sBlau); } } else f.bogen([[MI - 12, y + 42], [MI, y + 35], [MI + 12, y + 42]], F.sWeiss, 3);
  for (const x of [20, 56, 92]) { const p = (t * .8 + x) % 1; f.linie(x, 6 + p * 8, x, 16 + p * 8, T, 4); f.form([[x - 6, 15 + p * 8], [x + 6, 15 + p * 8], [x, 23 + p * 8]], T); f.linie(x, 6 + p * 8, x, 16 + p * 8, F.sGelb, 2); }
  return f;
}
/** Schlapper Fußball: oben eingedellt, unten platt, aus dem Ventil pfeift es. */
function ball({ t = 0, zu }) {
  const f = neu(), k = Math.abs(sin(t * 2)) * 2;
  lage(f, (g) => {
    for (let y = 22; y < 104; y++) for (let x = 6; x < 106; x++) {
      const nx = (x - MI) / 47, ny = (y - 66 - k) / (y > 66 ? 34 : 38), delle = ((x - 74) / 21) ** 2 + ((y - 22 - k) / 17) ** 2 < 1; if (nx * nx + ny * ny > 1 || delle) continue;
      const z = Math.sqrt(1 - nx * nx - ny * ny), fleck = [[0, .1, 1], [-.86, -.1, .4], [.86, .2, .4], [-.42, .84, .35], [.5, .82, .3], [-.36, -.8, .45]].some(([a, b, c]) => { const l = Math.hypot(a, b, c); return (nx * a + ny * b + z * c) / l > .925; });
      g.px(x, y, fleck ? (punkt(x, y) < ny ? PET[0] : PET[1]) : punkt(x, y) < (nx * .5 + ny * .9) * .9 ? F.linie : nx < -.3 && ny < -.2 ? F.weiss : F.papier);
    }
  });
  f.bogen([[55, 30 + k], [68, 44 + k], [84, 44 + k], [94, 36 + k]], F.grau4, 2);
  for (let i = 0; i < 3; i++) { const p = (t * 1.3 + i / 3) % 1; f.linie(78 + p * 12, 26 - i * 5 - p * 10, 84 + p * 14, 22 - i * 5 - p * 12, F.sWeiss, 2); }
  augen(f, MI, 60 + k, 17, 10, { t, zu, muede: F.linie, c: F.sWeiss }); f.bogen([[MI - 12, 86 + k], [MI, 79 + k], [MI + 12, 86 + k]], T, 3);
  return f;
}
/** Spiegelei mit Schwimmreifen in viel zu viel Öl. */
function ei({ t = 0, zu }) {
  const f = neu(), y0 = 52 + wackel(t, 1, 3), welle = (x, a) => 74 + a * 9 + sin(x * .14 + t * 3 + a * 2) * 3;
  lage(f, (g) => masse(g, MI, y0 + 14, 48, 25, [F.papier2, F.papier, F.weiss, F.weiss], t, { wellen: 7, hub: 6 }));
  lage(f, (g) => g.oval(MI, y0 + 9, 34, 17, (nx, ny) => (Math.floor((Math.atan2(ny, nx) + 7) / (TAU / 10)) % 2 ? F.weiss : F.rot2)));
  lage(f, (g) => g.oval(MI, y0 - 8, 26, 24, kugel([GOLD[1], GOLD[2], GOLD[3], GOLD[3], GOLD[4]], { ly: -.7, raster: 1 })));
  augen(f, MI, y0 - 12, 11, 8, { t, zu, c: F.sWeiss }); maul(f, MI, y0 + 4, 10, 6, { innen: GOLD[0] });
  for (let a = 0; a < 2; a++) for (let x = 0; x < GB; x++) { const o = Math.round(welle(x, a)); for (let y = o; y < 110; y++) if ((x - MI) ** 2 / 54 ** 2 + (y - 78) ** 2 / 32 ** 2 < 1) f.px(x, y, y < o + 2 ? T : y < o + 4 ? GOLD[4] : punkt(x, y) < (y - o) / 34 ? GOLD[1] : a ? GOLD[2] : GOLD[3]); }
  for (let i = 0; i < 4; i++) { const p = (t * .8 + i / 4) % 1; f.oval(20 + i * 24, 98 - p * 10, 2 + p * 2, 2 + p * 2, GOLD[4]); }
  return f;
}
export const WESEN = { ball, ei, rest, knoten, frage, fell, sonne, kartoffeln, schatten, heiss, matsch, schraube, wand, schweinehund, stapel, hunger, telefon, wind, scheibe, klinge, rechner };
