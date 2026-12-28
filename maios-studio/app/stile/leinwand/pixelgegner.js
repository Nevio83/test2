// Gegner und Requisiten für das Pixel-Spiel. Jeder Gegner ist ein Bildchen von 112 × 112 Punkten, Mitte (56, 56).
// o: t (Zeit, für Bewegung), wut (0–1, Augenbrauen), zu (Augen geschlossen), getroffen
import { F, LEER, Flaeche, reihe, kugel, punkt, zufall, mix, eng, schrift } from '/Marketing/cgi/spot/lib/pixel/pixel.js';
import { katzeGross } from '/Marketing/cgi/spot/lib/pixel/gross.js';

const T = F.tinte, OR = reihe('orange', 1, 5), GOLD = reihe('gold', 0, 4), BL = reihe('blau', 0, 4), ST = reihe('stein', 0, 4), PET = reihe('petrol', 0, 5);
export const GB = 112, MI = 56;
const neu = () => new Flaeche(GB, GB);

/** Böse Augen: Abstand, Größe, Farbe. */
export function augen(f, x, y, ab, r, o = {}) {
  const { t = 0, zu, c = F.sGelb, pup = F.sTinte, wut = 1, muede } = o, blick = Math.round(Math.sin(t * 1.9) * r * .22);
  for (const s of [-1, 1]) {
    const ax = x + s * ab;
    if (zu) { f.bogen([[ax - r, y], [ax, y + r * .7], [ax + r, y]], T, 2); continue; }
    f.oval(ax, y, r + 1, r + 1, T); f.oval(ax, y, r, r, c); f.oval(ax + blick, y + 1, r * .38, r * .55, pup); f.kasten(ax + blick - Math.round(r * .5), y - Math.round(r * .5), 2, 2, F.sWeiss);
    if (muede) { f.kasten(ax - r - 1, y - r - 1, 2 * r + 3, r + 1, (a, b) => ((a - ax) ** 2 + (b - y) ** 2 <= (r + 1.2) ** 2 ? muede : null)); f.linie(ax - r, y, ax + r, y, T, 2); }
    else if (wut > 0) f.form([[ax - s * (r + 2), y - r * .1], [ax - s * (r + 2), y - r - 3], [ax + s * (r + 2), y - r - 4], [ax + s * (r + 1), y - r * .9]], T);
  }
}
export function maul(f, x, y, b, h, o = {}) {                                  // Mund mit Zähnen, h > 0
  f.form([[x - b, y - h * .3], [x + b, y - h * .3], [x + b * .7, y + h], [x - b * .7, y + h]], T); f.form([[x - b + 2, y - h * .3 + 1], [x + b - 2, y - h * .3 + 1], [x + b * .65, y + h - 1], [x - b * .65, y + h - 1]], o.innen ?? F.rot1);
  if (o.zaehne !== false) for (let i = 0; i < 5; i++) { const zx = x - b * .72 + i * b * .36; f.form([[zx - 3, y - h * .3 + 1], [zx + 3, y - h * .3 + 1], [zx, y + h * .45]], F.weiss); }
}
export const wackel = (t, i, k = 1) => Math.sin(t * 3 + i * 1.7) * k;

// ---------- Die Gegner ----------
function fuge({ t = 0, zu }) {                                          // dunkler Belag, der aus dem Fugenkreuz quillt
  const f = neu(), S = [F.schatten, F.stein0, F.stein1, F.stein2];
  for (let y = 0; y < GB; y++) for (let x = 0; x < GB; x++) { const a = Math.abs(x - MI), b = Math.abs(y - 60), r = 8 + Math.sin(x * .3 + t * 2) * 1.6 + Math.sin(x * .13 + 2) * 2.4; if ((a < 9 + Math.sin(y * .28 + t * 2) * 2 && y > 4 && y < 108) || (b < r && x > 3 && x < 108)) f.px(x, y, S[1]); }
  f.oval(MI, 60, 35 + wackel(t, 1), 31 + wackel(t, 2), S[1]);
  for (const [x, l] of [[27, 13], [40, 20], [73, 17], [86, 9]]) { const q = l + wackel(t, x, 3); f.kasten(x, 78, 7, q, S[1]); f.oval(x + 3, 78 + q, 4, 5, S[1]); }
  f.umriss(T, true);
  f.oval(MI, 60, 33, 29, kugel(S, { ly: -.7, plus: -.05, raster: 1 }));
  for (let i = 0; i < 22; i++) { const x = 24 + zufall(i, 1) * 64, y = 36 + zufall(i, 2) * 48; f.scheibe(x, y, 1 + zufall(i, 3) * 2.4, zufall(i, 4) > .5 ? F.gruen0 : F.stein2); }
  augen(f, MI, 53, 14, 8, { t, zu }); maul(f, MI, 72, 17, 11, { innen: F.schatten });
  return f;
}
function kabelsalat({ t = 0, zu }) {
  const f = neu(), K = [[F.grau1, F.grau3], [F.papier2, F.weiss], [F.grau2, F.grau4], [OR[1], OR[3]]];
  f.oval(MI, 58, 34, 31, T); f.oval(MI, 58, 32, 29, F.schatten);
  for (let i = 0; i < 17; i++) { const a = i * 2.4, b = a + 2.1 + zufall(i, 1) * 1.8, r = 24 + zufall(i, 2) * 12, w = wackel(t, i, 1.6), P = [[MI + Math.cos(a) * r, 58 + Math.sin(a) * r * .9], [MI + Math.cos(a + 1) * 14 * (zufall(i, 3) * 3 - 1) + w, 58 + Math.sin(b) * 18 + w], [MI + Math.cos(b) * r, 58 + Math.sin(b) * r * .9]], [d, h] = K[i % 4]; f.bogen(P, T, 7); f.bogen(P, d, 5); f.bogen(P.map(([x, y]) => [x - 1, y - 1]), h, 1); }
  for (const s of [-1, 1]) { const y = 34 + wackel(t, s, 5), P = [[MI + s * 30, 62], [MI + s * 48, 76], [MI + s * 47, y + 12]]; f.bogen(P, T, 6); f.bogen(P, F.papier2, 4); const x = MI + s * 47; f.kasten(x - 6, y, 13, 13, T); f.kasten(x - 5, y + 1, 11, 11, (a, b, i) => (i < 3 ? F.weiss : F.papier2)); f.kasten(x - 4, y - 8, 9, 9, T); f.kasten(x - 3, y - 7, 7, 8, F.grau4); f.kasten(x - 1, y - 5, 3, 3, F.grau1); }
  f.oval(MI, 56, 25, 14, T); f.oval(MI, 56, 23, 12, F.schatten); augen(f, MI, 56, 12, 8, { t, zu, c: F.sOrange3 });
  const P = [[MI - 14, 78], [MI - 4, 71 + wackel(t, 4)], [MI + 5, 82], [MI + 15, 74]]; f.bogen(P, T, 7); f.bogen(P, F.sWeiss, 2);
  return f;
}
function reifen({ t = 0, zu }) {
  const f = neu(), q = 1 + Math.sin(t * 2.6) * .03, cy = 54 + 4 * q;
  const innen = (x, y) => Math.hypot(x - MI, (y - cy) / q);
  for (let y = 0; y < 102; y++) for (let x = 0; x < GB; x++) { const r = innen(x, y), breiter = y > 80 ? (y - 80) * .75 : 0; if (r < 42 || (y > 78 && y < 99 && Math.abs(x - MI) < 34 + breiter)) f.px(x, y, r > 38 || y > 90 ? F.grau1 : r > 25 ? (punkt(x, y) < (y - 20) / 90 ? F.schatten : F.grau1) : F.grau3); }
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; if (Math.sin(a) > .75) continue; const x = MI + Math.cos(a) * 40, y = cy + Math.sin(a) * 40 * q; f.linie(x, y, MI + Math.cos(a) * 35, cy + Math.sin(a) * 35 * q, F.grau3, 2); }
  f.umriss(T, true); f.oval(MI, cy, 25, 25 * q, T); f.oval(MI, cy, 23, 23 * q, kugel([F.grau2, F.grau3, F.grau4, F.linie]));
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + .3; f.scheibe(MI + Math.cos(a) * 19, cy + Math.sin(a) * 19, 1.6, T); }
  augen(f, MI, cy - 5, 9, 7, { t, zu, wut: .5 }); f.bogen([[MI - 10, cy + 14], [MI, cy + 7], [MI + 10, cy + 14]], T, 3);
  f.form([[88, 82], [96, 78], [98, 84]], T); f.linie(92, 78, 99, 73, F.grau4, 2); f.scheibe(100, 72, 3, T); f.scheibe(100, 72, 2, F.grau4);           // Nagel
  for (let i = 0; i < 4; i++) { const p = (t * .9 + i / 4) % 1; f.oval(94 - p * 0 + p * 15, 90 - i * 2 - p * 9, 2 + p * 3, 1 + p * 2, p > .75 ? LEER : F.weiss); }
  return f;
}
function funkloch({ t = 0, zu }) {
  const f = neu();
  for (let y = 0; y < GB; y++) for (let x = 0; x < GB; x++) { const dx = x - MI, dy = (y - 58) * 1.12, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), s = Math.sin(a * 3 + r * .19 - t * 4), rand = 46 + s * 5; if (r < rand) f.px(x, y, r < 25 ? F.sDunkel : r < 30 ? F.schatten : s > .35 ? (punkt(x, y) < (r - 24) / 22 ? BL[2] : BL[1]) : s > -.3 ? BL[0] : F.schatten); }
  f.umriss(T, true);
  for (let i = 0; i < 5; i++) { const p = (t * .45 + i / 5) % 1, a = i * 1.9 + p * 4, r = 50 * (1 - p) + 10, x = MI + Math.cos(a) * r, y = 58 + Math.sin(a) * r * .9, k = 1 - p * .6; for (let j = 0; j < 3; j++) { const q = (2 + j * 4) * k; for (let w = -45; w <= 45; w += 12) { const v = (w - 90) * Math.PI / 180; f.px(x + Math.cos(v) * q, y + Math.sin(v) * q, F.sTv1); } } }
  augen(f, MI, 54, 11, 7, { t, zu, c: F.sTv2 }); f.oval(MI, 73, 9, 5 + wackel(t, 1, 1.5), T); f.oval(MI, 73, 7, 3 + wackel(t, 1, 1.5), F.himmel1);
  return f;
}
function motorraum({ t = 0, zu }) {                                     // Wagenfront von vorn, die offene Haube ist das Maul
  const f = neu(), C = [F.himmel1, BL[0], BL[1], BL[2]], auf = 6 + Math.abs(Math.sin(t * 2.2)) * 7;
  f.form([[20, 44 - auf], [26, 14 - auf], [86, 14 - auf], [92, 44 - auf]], T); f.form([[22, 43 - auf], [28, 16 - auf], [84, 16 - auf], [90, 43 - auf]], (x, y) => (punkt(x, y) < (y - 4) / 44 ? C[1] : C[3])); f.linie(MI, 17 - auf, MI, 42 - auf, C[1], 2);
  f.form([[14, 47], [98, 47], [92, 44 - auf], [20, 44 - auf]], F.schatten); for (let i = 0; i < 9; i++) f.form([[20 + i * 8.6, 44 - auf], [26 + i * 8.6, 44 - auf], [23 + i * 8.6, 51 - auf]], F.grau4);
  f.form([[8, 52], [18, 46], [94, 46], [104, 52], [104, 88], [8, 88]], T); f.form([[10, 53], [19, 48], [93, 48], [102, 53], [102, 86], [10, 86]], (x, y) => (y < 51 ? C[3] : punkt(x, y) < (y - 50) / 34 ? C[1] : C[2]));
  f.kasten(38, 57, 36, 18, T); for (let i = 0; i < 6; i++) f.kasten(40 + i * 6, 59, 3, 14, F.grau3); f.kasten(4, 80, 104, 10, T); f.kasten(5, 81, 102, 8, (x, y, i, j) => (j < 2 ? F.grau4 : F.grau2)); f.kasten(44, 80, 24, 9, T); f.kasten(45, 81, 22, 7, F.papier);
  for (const x of [12, 86]) { f.kasten(x, 90, 14, 14, T); f.kasten(x + 2, 90, 10, 12, F.grau1); }
  augen(f, MI, 65, 34, 10, { t, zu, c: F.sOrange3 });
  return f;
}
function langeweile({ t = 0, zu }) {                                    // graue Wolke an der Decke, gähnt
  const f = neu(), S = [F.grau2, F.grau3, F.grau4, F.linie], g = Math.max(0, Math.sin(t * 1.5));
  const BA = [[MI, 52, 34], [28, 60, 22], [84, 60, 22], [38, 40, 20], [72, 38, 22], [MI, 72, 28], [18, 70, 13], [95, 71, 13]];
  for (const [x, y, r] of BA) f.oval(x, y + wackel(t, x, 1), r, r * .86, T); f.umriss(T, true); for (const [x, y, r] of BA) f.oval(x, y + wackel(t, x, 1), r - 1, (r - 1) * .86, kugel(S, { ly: -.8, raster: 1 }));
  f.oval(MI, 56, 32, 24, (nx, ny, x, y) => (punkt(x, y) < .5 ? F.grau4 : F.linie)); augen(f, MI, 50, 15, 9, { t, zu: zu || g > .6, muede: F.grau3, c: F.sWeiss }); f.oval(MI, 72, 7 + g * 6, 3 + g * 9, T); f.oval(MI, 72, 5 + g * 6, 1 + g * 8, F.rot1); if (g > .5) f.oval(MI, 78, 5, 3, F.wange);
  for (let i = 0; i < 3; i++) { const p = (t * .4 + i / 3) % 1; if (p < .9) schrift(f, 'Z', 88 + p * 12, 34 - p * 28, F.sWeiss, { kontur: T, gross: p > .5 ? 2 : 1, deko: true }); }
  return f;
}
function wecker({ t = 0, zu }) {
  const f = neu(), r = Math.round(Math.sin(t * 40) * 1.5), x = MI + r, y = 62;
  for (const s of [-1, 1]) { f.linie(x + s * 20, y + 26, x + s * 29, y + 40, T, 8); f.linie(x + s * 20, y + 26, x + s * 29, y + 40, GOLD[2], 5); f.linie(x + s * 16, y - 28, x + s * 22, y - 36, T, 6); f.oval(x + s * 25, y - 39, 17, 13, T); f.oval(x + s * 25, y - 39, 15, 11, kugel([GOLD[0], GOLD[1], GOLD[2], GOLD[3], GOLD[4]])); f.form([[x + s * 8, y - 32], [x + s * 38, y - 24], [x + s * 41, y - 30], [x + s * 12, y - 38]], LEER); }
  f.linie(x, y - 34, x, y - 46, T, 5); f.oval(x + Math.round(Math.sin(t * 40) * 6), y - 47, 5, 5, T); f.oval(x + Math.round(Math.sin(t * 40) * 6), y - 47, 3, 3, F.grau4);
  f.scheibe(x, y, 36, T); f.scheibe(x, y, 34, kugel([OR[0], OR[1], OR[2], OR[3], OR[4]], { raster: .8 })); f.scheibe(x, y, 27, T); f.scheibe(x, y, 25, F.papier);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; f.linie(x + Math.sin(a) * 23, y - Math.cos(a) * 23, x + Math.sin(a) * (i % 3 ? 21 : 18), y - Math.cos(a) * (i % 3 ? 21 : 18), T, i % 3 ? 1 : 2); }
  augen(f, x, y - 5, 10, 7, { t, zu }); f.form([[x - 12, y + 9], [x + 12, y + 9], [x + 8, y + 18], [x - 8, y + 18]], T); f.kasten(x - 9, y + 10, 19, 3, F.weiss); f.kasten(x - 6, y + 14, 13, 3, F.rot2);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) f.linie(MI + s * (45 + i * 2), 14 + i * 9, MI + s * (52 + i * 2), 9 + i * 9, Math.floor(t * 9 + i) % 2 ? F.sGelb : T, 2);
  return f;
}
function fettfilm({ t = 0, zu, ohne }) {                                // glibberiger Film, der sich die Brille aufgesetzt hat; ohne: ohne Brille
  const f = neu(), S = [GOLD[0], GOLD[1], GOLD[2], GOLD[3], GOLD[4]];
  for (let y = 20; y < 104; y++) for (let x = 0; x < GB; x++) { const b = 26 + (y - 20) * .27 + Math.sin(y * .22 + t * 2.2) * 2 + (y > 90 ? (y - 90) * .9 : 0); if (Math.abs(x - MI) < b * Math.min(1, Math.sqrt((y - 19) / 22))) f.px(x, y, S[2]); }
  f.umriss(T, true); f.oval(MI, 60, 36, 42, (nx, ny, x, y) => (f.an(x, y) === S[2] ? kugel(S, { raster: 1, plus: .05 })(nx, ny, x, y) : null)); for (const [x, y, r] of [[36, 88, 5], [78, 92, 6], [62, 34, 4], [48, 96, 3], [84, 76, 3]]) { f.oval(x, y + wackel(t, x, 1.5), r, r, S[1]); f.oval(x - 1, y - 1 + wackel(t, x, 1.5), r - 2, r - 2, S[4]); }
  if (ohne) { augen(f, MI, 53, 15, 9, { t, zu }); maul(f, MI, 78, 16, 10, { zaehne: false, innen: GOLD[0] }); return f; }
  for (const s of [-1, 1]) { const cx = MI + s * 19; f.oval(cx, 53, 18, 16, T); f.oval(cx, 53, 15, 13, (nx, ny, x, y) => (punkt(x, y) < .55 ? F.linie : BL[4])); for (let i = 0; i < 4; i++) f.oval(cx - 4 + i * 1.5, 57 - i, 8 - i * 2, 6 - i * 1.5, i % 2 ? F.linie : F.grau4); }
  f.kasten(MI - 4, 50, 9, 4, T); f.linie(MI - 36, 50, 9, 46, T, 3); f.linie(MI + 36, 50, 103, 46, T, 3); augen(f, MI, 53, 19, 6, { t, zu, c: F.sWeiss, wut: .5 }); maul(f, MI, 82, 15, 9, { zaehne: false, innen: GOLD[0] });
  return f;
}
function akku({ t = 0, zu, text = '2 %' }) {
  const f = neu(), hopp = Math.abs(Math.sin(t * 3)) * 3, y = 14 - hopp;
  for (const s of [-1, 1]) { f.bogen([[MI + s * 28, y + 54], [MI + s * 46, y + 62], [MI + s * 44, y + 40 + wackel(t, s, 5)]], T, 8); f.bogen([[MI + s * 28, y + 54], [MI + s * 46, y + 62], [MI + s * 44, y + 40 + wackel(t, s, 5)]], F.grau2, 5); f.scheibe(MI + s * 44, y + 38 + wackel(t, s, 5), 6, T); f.scheibe(MI + s * 44, y + 38 + wackel(t, s, 5), 4, F.grau4); f.linie(MI + s * 13, y + 88, MI + s * 14, 103, T, 8); f.linie(MI + s * 13, y + 88, MI + s * 14, 102, F.grau2, 5); f.oval(MI + s * 17, 104, 9, 4, T); }
  f.kasten(MI - 11, y, 23, 9, T); f.kasten(MI - 9, y + 2, 19, 7, (a, b, i) => (i < 5 ? F.weiss : F.grau4)); f.kasten(MI - 30, y + 7, 61, 86, T); f.kasten(MI - 28, y + 9, 57, 82, (a, b, i) => (i < 4 ? F.grau4 : i > 50 ? F.grau1 : F.grau2)); f.kasten(MI - 23, y + 14, 47, 72, T); f.kasten(MI - 21, y + 16, 43, 68, F.schatten);
  const an = Math.floor(t * 4) % 2; f.kasten(MI - 19, y + 76, 39, 7, an ? F.sRot : F.rot1); schrift(f, text, MI, y + 61, an ? F.sRot : F.sWeiss, { mitte: true, gross: 1, deko: true });
  augen(f, MI, y + 34, 10, 8, { t, zu, c: F.sRot, pup: F.sWeiss }); f.bogen([[MI - 10, y + 56], [MI, y + 49], [MI + 10, y + 56]], F.sWeiss, 2);
  return f;
}
function rotwein({ t = 0, zu }) {
  const f = neu(), S = [F.rot1, F.rot1, F.rot2, F.rot2];
  for (let y = 0; y < GB; y++) for (let x = 0; x < GB; x++) { const a = Math.atan2(y - 66, x - MI), r = Math.hypot(x - MI, (y - 66) * 1.15), R = 34 + Math.sin(a * 5 + 1) * 5 + Math.sin(a * 9 + t * 2.4) * 3 + Math.sin(a * 3 - t) * 2; if (r < R) f.px(x, y, F.rot1); }
  for (const [x, y, r] of [[10, 44, 4], [18, 96, 5], [101, 88, 4], [98, 38, 3], [6, 74, 3]]) f.oval(x + wackel(t, x, 1), y, r, r * .8, F.rot1); for (const [x, l] of [[34, 12], [50, 18], [76, 14]]) { f.kasten(x, 90, 6, l + wackel(t, x, 2), F.rot1); f.oval(x + 2.5, 90 + l + wackel(t, x, 2), 4, 5, F.rot1); }
  f.umriss(T, true); f.oval(MI, 66, 32, 27, kugel(S, { raster: 1 })); f.oval(42, 50, 6, 3, F.rosa);
  augen(f, MI, 62, 13, 8, { t, zu }); maul(f, MI, 79, 14, 9, { innen: F.schatten });
  // Weinglas als Hut
  const h = 34 + wackel(t, 2, 1); f.linie(MI + 4, h, MI + 9, h - 16, T, 4); f.linie(MI + 4, h, MI + 9, h - 16, F.linie, 2); f.form([[MI - 10, h - 2], [MI + 18, h + 5], [MI + 17, h + 8], [MI - 11, h + 1]], T); f.form([[MI - 4, h - 34], [MI + 28, h - 28], [MI + 20, h - 13], [MI + 6, h - 15]], T); f.form([[MI - 2, h - 32], [MI + 26, h - 27], [MI + 19, h - 15], [MI + 7, h - 17]], (x, y) => (y > h - 24 ? F.rot2 : F.weiss));
  return f;
}
function eis({ t = 0, zu }) {
  const f = neu(), S = [BL[2], BL[3], BL[4], F.weiss], Z = [[56, 4], [40, 22], [22, 10], [24, 36], [4, 40], [18, 58], [6, 82], [28, 82], [32, 104], [48, 92], [60, 108], [70, 92], [88, 100], [86, 80], [108, 76], [94, 56], [106, 34], [86, 34], [86, 12], [70, 24]];
  f.form(Z.map(([x, y], i) => [x + wackel(t, i, .8), y + wackel(t, i + 3, .8)]), S[1]); f.umriss(T, true);
  for (const [P, c] of [[[[56, 6], [42, 24], [56, 50]], S[3]], [[[56, 6], [68, 26], [56, 50]], S[2]], [[[24, 13], [26, 37], [50, 46]], S[3]], [[[6, 41], [20, 58], [46, 56]], S[2]], [[[84, 14], [70, 26], [62, 48]], S[2]], [[[104, 36], [92, 56], [64, 54]], S[1]], [[[8, 81], [30, 80], [48, 62]], S[2]], [[[33, 101], [48, 90], [52, 66]], S[1]], [[[60, 105], [68, 90], [58, 66]], S[0]], [[[86, 98], [84, 80], [66, 64]], S[0]], [[[105, 75], [92, 58], [66, 60]], S[1]]]) f.form(P, (x, y) => (punkt(x, y) < .82 ? c : S[1]));
  f.oval(MI, 58, 27, 21, (nx, ny, x, y) => (punkt(x, y) < .75 - ny * .3 ? S[2] : S[3])); augen(f, MI, 54, 12, 8, { t, zu, c: F.sTv2 }); maul(f, MI, 71, 13, 8, { innen: BL[0] }); for (const [x, y] of [[30, 26], [82, 28], [22, 70], [90, 66]]) { const an = Math.floor(t * 5 + x) % 4 === 0; if (an) { f.linie(x - 3, y, x + 3, y, F.sWeiss); f.linie(x, y - 3, x, y + 3, F.sWeiss); } }
  return f;
}
function katze({ t = 0, zu, froh }) {
  const q = katzeGross({ augen: zu || (!froh && Math.sin(t * 1.3) > .85) ? 'zu' : 'auf', pupille: froh ? 8 : 2, schwanz: Math.sin(t * 3), socke: false, miau: froh }), f = new Flaeche(130, 136);
  f.setze(q, 0, 0); if (!zu && !froh) for (const s of [-1, 1]) { const ax = 58 + s * 18; f.kasten(ax - 11, 58, 23, 9, (x, y) => ((x - ax) ** 2 + (y - 69) ** 2 <= 128 ? F.katze2 : null)); f.linie(ax - 10, 67, ax + 10, 67, T, 2); }
  return f;
}
export const GEGNER = { fuge, kabelsalat, reifen, funkloch, motorraum, langeweile, wecker, fettfilm, akku, rotwein, eis, katze };

// ---------- Was man sonst nehmen könnte: gemalt vor der großen Figur, Bezugspunkt = Hand (x, y) ----------
export const REQUISIT = {
  zahnbuerste: (f, x, y, t) => { const w = Math.sin(t * 22) * 3; f.linie(x + w, y + 6, x + 8 + w, y - 44, T, 8); f.linie(x + w, y + 6, x + 8 + w, y - 44, PET[4], 5); f.linie(x + 4 + w, y - 30, x + 7 + w, y - 44, F.weiss, 5); f.kasten(x - 7 + w, y - 50, 14, 16, T); f.kasten(x - 6 + w, y - 49, 11, 14, (a, b, i, j) => (j % 3 === 2 ? F.linie : j < 6 ? PET[3] : F.weiss)); },
  kabel: (f, x, y, t) => { for (const [d, c] of [[7, T], [4, F.papier]]) { f.bogen([[x, y - 4], [x - 26, y - 20], [x + 20, y - 34], [x - 10, y - 48 + wackel(t, 1, 2)]], c, d); f.bogen([[x, y - 6], [x + 26, y - 20], [x - 28, y - 36], [x + 8, y - 54 + wackel(t, 2, 2)]], c, d); f.bogen([[x - 18, y - 30], [x, y - 12], [x + 20, y - 26]], c, d); } f.kasten(x + 3, y - 62 + wackel(t, 2, 2), 11, 12, T); f.kasten(x + 4, y - 61 + wackel(t, 2, 2), 9, 10, F.papier2); f.kasten(x + 5, y - 68 + wackel(t, 2, 2), 7, 7, T); f.kasten(x + 6, y - 67 + wackel(t, 2, 2), 5, 6, F.grau4); },
  laptop: (f, x, y, t) => { const w = Math.round(Math.sin(t * 5) * 3); f.kasten(x - 26 + w, y - 44, 52, 34, T); f.kasten(x - 24 + w, y - 42, 48, 30, F.grau2); f.kasten(x - 21 + w, y - 39, 42, 24, F.sBlau); f.form([[x - 32 + w, y - 2], [x + 32 + w, y - 2], [x + 26 + w, y - 10], [x - 26 + w, y - 10]], T); f.form([[x - 29 + w, y - 4], [x + 29 + w, y - 4], [x + 25 + w, y - 9], [x - 25 + w, y - 9]], F.grau4); const a = Math.floor(t * 8) % 8; for (let i = 0; i < 8; i++) { const q = i / 8 * Math.PI * 2; f.kasten(x + w + Math.round(Math.cos(q) * 7), y - 27 + Math.round(Math.sin(q) * 7), 2, 2, i === a ? F.sWeiss : (a - i + 8) % 8 < 4 ? F.sMond : F.sGrau2); } },
  tasse: (f, x, y, t) => { f.bogen([[x + 12, y - 25], [x + 28, y - 26], [x + 26, y - 9], [x + 12, y - 8]], T, 6); f.bogen([[x + 12, y - 25], [x + 28, y - 26], [x + 26, y - 9], [x + 12, y - 8]], F.papier, 3); f.kasten(x - 13, y - 32, 27, 32, T); f.kasten(x - 12, y - 31, 25, 30, (a, b, i) => (i < 5 ? F.weiss : i > 19 ? F.linie : F.papier)); f.kasten(x - 12, y - 31, 25, 4, F.haar2); f.form([[x - 6, y - 20], [x + 8, y - 20], [x + 1, y - 9]], BL[3]); for (let i = 0; i < 4; i++) f.linie(x + 1 + i * 6 - 9, y - 40 - (Math.floor(t * 5 + i) % 3), x + 1 + i * 6 - 9, y - 37 - (Math.floor(t * 5 + i) % 3), F.sTv1, 2); },
  brille: (f, x, y, t) => { const w = Math.round(Math.sin(t * 16) * 2); f.form([[x - 24, y - 6], [x + 20, y - 12], [x + 24, y + 12], [x - 20, y + 14]], T); f.form([[x - 22, y - 5], [x + 18, y - 10], [x + 22, y + 11], [x - 18, y + 12]], (a, b) => ((a + b) % 9 < 2 ? OR[3] : OR[2])); for (const s of [-1, 1]) { const cx = x + s * 14 + w; f.oval(cx, y - 24, 14, 12, T); f.oval(cx, y - 24, 11, 9, (nx, ny, a, b) => (punkt(a, b) < .55 ? GOLD[3] : BL[4])); f.oval(cx - 1, y - 23, 7, 5, F.linie); f.oval(cx - 1, y - 23, 4, 2, GOLD[4]); } f.kasten(x - 3 + w, y - 26, 7, 3, T); },
  karte: (f, x, y, t) => { const w = Math.round(Math.sin(t * 24) * 3); f.form([[x - 16 + w, y - 4], [x - 8 + w, y - 44], [x + 20 + w, y - 38], [x + 12 + w, y + 2]], T); f.form([[x - 14 + w, y - 5], [x - 7 + w, y - 42], [x + 18 + w, y - 37], [x + 11 + w, y]], (a, b) => (b < y - 34 && b > y - 40 ? F.grau1 : PET[3])); f.kasten(x - 6 + w, y - 24, 8, 6, GOLD[3]); for (let i = 0; i < 6; i++) { const p = (t * 2 + i / 6) % 1; f.kasten(x + w - 14 + i * 7, y - 48 - p * 16 + i % 2 * 4, 2, 2, p < .85 ? F.sWeiss : LEER); } },
  kissen: (f, x, y, t) => { const w = Math.round(Math.sin(t * 6) * 1); f.form([[x - 30, y - 38 + w], [x + 28, y - 42 + w], [x + 32, y + 2 + w], [x - 26, y + 6 + w]], T); f.form([[x - 27, y - 36 + w], [x + 26, y - 39 + w], [x + 29, y + w], [x - 24, y + 3 + w]], (a, b) => ((a - x) % 12 === 0 || (b - y) % 12 === 0 ? PET[5] : punkt(a, b) < (b - y + 40) / 60 ? PET[2] : PET[3])); f.scheibe(x + 1, y - 18 + w, 3, T); f.scheibe(x + 1, y - 18 + w, 2, GOLD[3]); },
  handy: (f, x, y, t) => { f.kasten(x - 12, y - 42, 25, 46, T); f.kasten(x - 11, y - 41, 23, 44, F.grau1); f.kasten(x - 9, y - 37, 19, 35, F.sTv1); f.kasten(x - 9, y - 37, 19, 5, F.sTv2); for (let i = 0; i < 3; i++) f.kasten(x - 7, y - 30 + ((i * 9 + Math.floor(t * 12)) % 26), 15, 6, [F.sOrange2, F.sWeiss, F.sGelb][i]); },
  zettel: (f, x, y, t) => { const w = Math.round(Math.sin(t * 5) * 2); f.form([[x - 17 + w, y - 44], [x + 17 + w, y - 48], [x + 20, y + 2], [x - 15, y + 5]], T); f.form([[x - 15 + w, y - 42], [x + 15 + w, y - 46], [x + 18, y], [x - 13, y + 3]], (a, b) => (b % 6 === 0 && a > x - 9 && a < x + 11 ? F.grau4 : F.papier)); f.form([[x + 9 + w, y - 46], [x + 16 + w, y - 46], [x + 16 + w, y - 38]], F.linie); f.kasten(x - 9 + w, y - 38, 15, 2, OR[2]); },
  buecher: (f, x, y, t) => { const w = Math.round(Math.sin(t * 4) * 2); [[36, PET[2], PET[4]], [30, OR[1], OR[3]], [34, GOLD[1], GOLD[3]]].forEach(([b, d, h], i) => { const y0 = y - 8 - i * 12, x0 = x - b / 2 + w * i; f.kasten(x0 - 1, y0 - 1, b + 2, 13, T); f.kasten(x0, y0, b, 11, (a, c, p, q) => (q < 2 || q > 8 || p < 4 ? (q < 1 ? h : d) : q % 2 ? F.papier : F.linie)); }); },
  loeffel: (f, x, y, t) => { const w = Math.round(Math.sin(t * 6) * 3); f.linie(x, y, x + 5 + w, y - 34, T, 6); f.linie(x, y, x + 5 + w, y - 34, F.grau4, 3); f.oval(x + 6 + w, y - 42, 10, 13, T); f.oval(x + 6 + w, y - 42, 8, 11, F.grau4); f.oval(x + 5 + w, y - 43, 5, 8, F.linie); f.px(x + 3 + w, y - 47, F.weiss); f.px(x + 3 + w, y - 46, F.weiss); },
  kabelhand: (f, x, y) => { f.bogen([[x, y - 6], [x + 4, y - 30], [x - 10, y - 40]], T, 7); f.bogen([[x, y - 6], [x + 4, y - 30], [x - 10, y - 40]], F.papier, 4); }
};
