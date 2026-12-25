// Große Bilder für die Nahaufnahmen: Gesicht mit Handy, Kerze oder Stirnlampe, Katze mit Socke, Sicherungskasten mit Hand.
import { F, Flaeche, reihe, kugel, mix, punkt, schrift } from './pixel.js';
const T = F.tinte, OR = reihe('orange', 1, 5), HT = reihe('haut', 0, 4), HA = reihe('haar', 0, 4), KZ = reihe('katze', 1, 5), GOLD = reihe('gold', 0, 4);
/* Büste, 120 × 132, Mitte x = 60. o: augen (auf, zu, froh, weit, genervt), mund (zu, handy, pust, froh, auf), blick [-1..1], lampe (0/1), haende */
export function bueste(o = {}) {
  const f = new Flaeche(130, 136), x = 65, hy = 66, bl = o.blick || 0, kopf_ = (rx, ry, r, opt) => kugel(r, { lx: -.5, ly: -.55, lz: .67, ...opt });
  // Schultern und Kapuze
  f.oval(x, 134, 50, 32, T); f.oval(x, 134, 48, 30, kugel([OR[0], OR[1], OR[1], OR[2], OR[2], OR[3]], { ly: -.8, raster: .8 })); f.oval(x, 108, 31, 15, T); f.oval(x, 108, 29, 13, kugel([OR[0], OR[1], OR[2], OR[2], OR[3]], { ly: -.8 })); f.oval(x, 104, 21, 10, T); f.oval(x, 103, 20, 9, OR[0]);
  f.kasten(x - 9, 92, 18, 16, T); f.kasten(x - 8, 92, 16, 15, (a, b, i, j) => j < 6 ? HT[1] : HT[2]);
  for (const r of [-1, 1]) { f.linie(x + r * 12, 111, x + r * 13, 127, T, 4); f.linie(x + r * 12, 111, x + r * 13, 126, F.papier, 2); f.kasten(x + r * 13 - 1, 126, 3, 4, T); }
  // Haare hinten, Dutt
  f.scheibe(x + 2, 13, 13, T); f.oval(x + 2, 13, 12, 12, kugel([HA[1], HA[2], HA[3], HA[3], HA[4]], { ly: -.6 })); f.linie(x - 6, 9, x + 4, 4, HA[4]); f.linie(x - 7, 15, x + 8, 19, HA[1]);
  f.oval(x, hy - 7, 42, 41, T); f.oval(x, hy - 7, 41, 40, kugel([HA[0], HA[1], HA[2], HA[2], HA[3]], { ly: -.5, raster: .7 }));
  for (const r of [-1, 1]) { f.oval(x + r * 37, hy + 8, 7, 9, T); f.oval(x + r * 37, hy + 8, 6, 8, r < 0 ? HT[3] : HT[2]); f.oval(x + r * 37, hy + 9, 3, 4, HT[1]); }
  // Gesicht
  f.oval(x, hy + 4, 35, 34, T); f.oval(x, hy + 4, 34, 33, kugel([HT[1], HT[2], HT[3], HT[3], HT[3], HT[4]], { lx: -.35, ly: -.35, lz: .87, raster: .5 }));
  for (const r of [-1, 1]) f.oval(x + r * 22, hy + 17, 7, 4, (nx, ny, a, b) => punkt(a, b) < .62 ? F.wange : null);
  // Pony
  f.form([[x - 36, hy + 2], [x - 38, hy - 16], [x - 26, hy - 36], [x, hy - 43], [x + 26, hy - 36], [x + 38, hy - 16], [x + 36, hy + 2], [x + 31, hy - 9], [x + 22, hy - 16], [x + 8, hy - 19], [x - 8, hy - 14], [x - 20, hy - 12], [x - 29, hy - 6]], (a, b) => { const v = (b - hy + 43) / 34 + Math.abs(a - x + 10) / 70, w = (a * 2 + b) % 9 < 1; return w ? HA[1] : punkt(a, b) < v - .3 ? HA[1] : punkt(a, b) < v ? HA[2] : HA[3]; });
  for (const [q, w] of [[[-36, 2], [-29, -6]], [[-29, -6], [-20, -12]], [[-20, -12], [-8, -14]], [[-8, -14], [8, -19]], [[8, -19], [22, -16]], [[22, -16], [31, -9]], [[31, -9], [36, 2]]]) f.linie(x + q[0], hy + q[1], x + w[0], hy + w[1], T); f.bogen([[x - 22, hy - 32], [x - 12, hy - 38], [x + 2, hy - 39]], HA[4], 2);
  // Augen
  const A = o.augen || 'auf', ay = hy + 4;
  for (const r of [-1, 1]) {
    const ax = x + r * 14; if (A === 'zu') { f.bogen([[ax - 7, ay], [ax, ay + 4], [ax + 7, ay]], T, 2); continue; } if (A === 'froh') { f.bogen([[ax - 7, ay + 3], [ax, ay - 6], [ax + 7, ay + 3]], T, 3); continue; }
    const g = A === 'weit' ? 1.18 : 1, sch = A === 'genervt'; f.oval(ax, ay, 8 * g, 9 * g, T); f.oval(ax, ay, 7 * g, 8 * g, F.weiss); const ix = ax + bl * 3, iy = ay + (o.hoehe || 0) * 3 + 1, ir = A === 'weit' ? 3 : 4.4; f.oval(ix, iy, ir, ir + 1, T); f.oval(ix, iy + 1, ir - 1.2, ir - .6, F.haar3); f.scheibe(ix, iy, ir * .45, T); f.kasten(ix - 3, iy - 4, 3, 3, F.weiss); f.px(ix + 2, iy + 2, F.weiss);
    if (sch) { f.kasten(ax - 9, ay - 11, 19, 8, (a, b) => { const q = (a - ax) / 8, w = (b - ay) / 9; return q * q + w * w <= 1.05 ? HT[2] : null; }); f.linie(ax - 8, ay - 4, ax + 8, ay - 4, T, 2); }
  }
  const br = { auf: [-16, -16], weit: [-20, -19], genervt: [-10, -15], froh: [-17, -15], zu: [-13, -14] }[A] || [-16, -16]; for (const r of [-1, 1]) f.linie(x + r * 7, ay + br[0], x + r * 21, ay + br[1], HA[0], 3);
  f.kasten(x - 1, hy + 13, 4, 2, HT[1]); f.px(x - 1, hy + 12, HT[4]);
  // Mund
  const my = hy + 25, M = o.mund || 'zu';
  if (M === 'zu') f.linie(x - 5, my, x + 5, my, F.haut0, 2);
  if (M === 'auf') { f.oval(x, my, 6, 6, T); f.oval(x, my, 5, 5, F.haut0); f.oval(x, my + 3, 3, 2, F.wange); }
  if (M === 'froh') { f.form([[x - 15, my - 5], [x + 15, my - 5], [x + 12, my + 3], [x + 5, my + 8], [x - 5, my + 8], [x - 12, my + 3]], T); f.form([[x - 13, my - 4], [x + 13, my - 4], [x + 10, my + 3], [x + 4, my + 6], [x - 4, my + 6], [x - 10, my + 3]], F.haut0); f.kasten(x - 12, my - 4, 25, 4, F.weiss); f.oval(x, my + 5, 6, 2, F.wange); }
  if (M === 'pust') { f.oval(x, my, 4, 4, T); f.oval(x, my, 2.4, 2.4, F.haut0); for (const r of [-1, 1]) f.bogen([[x + r * 11, my - 4], [x + r * 15, my], [x + r * 11, my + 5]], HT[1]); }
  if (M === 'handy') { f.oval(x, my - 2, 20, 16, T); f.oval(x, my - 2, 18, 14, F.haut0); handy(f, x - 36, my - 11); for (const [y0, h] of [[my - 15, 7], [my + 6, 6]]) { f.kasten(x - 12, y0, 25, h, T); f.kasten(x - 11, y0 + (y0 < my ? 0 : 1), 23, h - 1, (a, b, i) => i % 6 === 5 ? F.linie : F.weiss); } f.kasten(x + 15, my + 11, 3, 5, F.sTv2); f.px(x + 16, my + 10, F.sTv2); }
  if (o.lampe !== undefined) lampeVorn(f, x, hy - 24, o.lampe);
  if (o.haende) for (const r of [-1, 1]) { const w = Math.sin((o.wink || 0) * Math.PI * 2) * r; hand(f, x + r * 51 + Math.round(w * 2), 95 - Math.round(Math.abs(w) * 2), r, w); }
  return f;
}
function handy(f, x, y) {                                                // quer zwischen den Zähnen
  f.kasten(x, y + 1, 72, 20, T); f.kasten(x + 1, y, 70, 22, T); f.kasten(x + 2, y + 2, 68, 18, F.grau1); f.kasten(x + 6, y + 4, 58, 14, F.sTv1); f.kasten(x + 6, y + 4, 58, 3, F.sTv2); for (const [i, c] of [[0, F.sOrange2], [1, F.sGelb], [5, F.sPetrol3], [6, F.sRot]]) f.kasten(x + 9 + i * 8, y + 10, 5, 5, c); f.kasten(x + 66, y + 9, 2, 4, F.grau4);
}
function lampeVorn(f, x, y, an) {                                        // Stirnlampe von vorn: Band, Gehäuse, goldener Ring
  for (let i = -40; i <= 40; i++) { const yy = y + 4 - Math.round(Math.sqrt(1 - (i / 43) ** 2) * 9) + 8; for (let j = 0; j < 9; j++) f.px(x + i, yy + j, j === 0 || j === 8 ? T : (Math.floor((i + 80) / 3) + j) % 3 === 0 && j > 1 && j < 7 ? F.gold2 : F.grau1); }
  for (let j = 0; j < 30; j++) for (let i = -4; i <= 4; i++) f.px(x + i, y - 27 + j, Math.abs(i) === 4 ? T : (j + i + 9) % 4 === 0 && Math.abs(i) < 3 ? F.gold2 : F.grau1);
  f.kasten(x - 18, y - 9, 37, 24, T); f.kasten(x - 17, y - 8, 35, 22, (a, b, i, j) => j < 2 ? F.grau3 : j > 18 ? F.schatten : F.grau1); f.scheibe(x, y + 2, 16, T); f.scheibe(x, y + 2, 15, F.grau2); f.scheibe(x, y + 2, 13, T);
  f.oval(x, y + 2, 12, 12, kugel([GOLD[0], GOLD[1], GOLD[2], GOLD[3], GOLD[4]], { kontrast: 1.2 })); for (let i = 0; i < 8; i++) { const w = i * Math.PI / 4 + .39; f.scheibe(x + Math.cos(w) * 12, y + 2 + Math.sin(w) * 12, 1.6, T); } f.scheibe(x, y + 2, 8, T); f.scheibe(x, y + 2, 7, an ? F.sCreme : F.grau4); if (an) f.scheibe(x, y + 2, 5, F.sWeiss); else { f.scheibe(x, y + 2, 4, F.grau2); f.kasten(x - 4, y - 2, 3, 2, F.weiss); }
  f.kasten(x + 19, y + 3, 4, 6, T); f.kasten(x + 19, y + 4, 3, 4, F.sGruen);
}
export function hand(f, x, y, r, w = 0) {                                       // offene Hand, Ärmel nach unten
  f.kasten(x - 8, y + 14, 17, 26, T); f.kasten(x - 7, y + 15, 15, 25, (a, b, i, j) => j < 3 ? OR[3] : i < 4 ? OR[1] : OR[2]); f.oval(x, y + 6, 10, 10, T); for (let i = 0; i < 4; i++) { const fx = x - 7 + i * 5; f.linie(fx, y + 1, fx + (i - 1.5) * 1.7 + w * 5, y - 11 + Math.abs(i - 1.4) * 1.8, T, 6); } f.linie(x - r * 8, y + 8, x - r * 15, y + 1, T, 6);
  f.oval(x, y + 6, 9, 9, kugel([HT[2], HT[3], HT[3], HT[4]])); for (let i = 0; i < 4; i++) { const fx = x - 7 + i * 5; f.linie(fx, y + 1, fx + (i - 1.5) * 1.7 + w * 5, y - 11 + Math.abs(i - 1.4) * 1.8, HT[3], 4); } f.linie(x - r * 8, y + 8, x - r * 15, y + 1, HT[3], 4); f.bogen([[x - 5, y + 4], [x, y + 8], [x + 6, y + 5]], HT[1]);
}
export function kerze(f, x, y, an, t) {                                  // Unterkante y
  f.kasten(x - 6, y - 34, 13, 34, T); f.kasten(x - 5, y - 33, 11, 33, (a, b, i, j) => i < 2 ? F.weiss : i > 8 ? F.linie : F.papier2); f.kasten(x - 6, y - 35, 6, 9, T); f.kasten(x - 5, y - 34, 4, 7, F.weiss); f.kasten(x, y - 39, 2, 5, T);
  if (an) { const w = Math.round(Math.sin(t * 9) * 1.2); f.oval(x + w * .5, y - 46, 5, 8, F.sOrange2); f.oval(x + w * .7, y - 46, 4, 7, F.sOrange3); f.oval(x + w * .5, y - 44, 3, 5, F.sGelb); f.oval(x, y - 42, 1.4, 3, F.sCreme); f.px(x + w, y - 55, F.sOrange3); f.px(x + w, y - 56, F.sOrange2); }
}
export function faust(f, x, y) {                                         // Hand, die etwas Senkrechtes hält, Ärmel nach unten
  f.kasten(x - 11, y + 5, 24, 40, T); f.kasten(x - 10, y + 6, 22, 40, (a, b, i, j) => j < 4 ? OR[3] : i < 6 ? OR[1] : OR[2]); f.oval(x + 1, y - 3, 13, 10, T); f.oval(x + 1, y - 3, 12, 9, kugel([HT[2], HT[3], HT[3], HT[4]])); for (let i = 0; i < 3; i++) f.linie(x - 9, y - 7 + i * 5, x + 5, y - 8 + i * 5, T); f.linie(x + 9, y - 10, x + 2, y - 12, T, 6); f.linie(x + 9, y - 10, x + 2, y - 12, HT[4], 4);
}
/* Katze mit Socke, Kopfmitte bei (58, 70). o: augen, pupille, miau, schwanz, socke */
export function katzeGross(o = {}) {
  const f = new Flaeche(130, 136), x = 58, y = 70; for (const [c, d] of [[T, 13], [KZ[1], 10]]) f.bogen([[x + 30, 128], [x + 66, 130], [x + 58 + (o.schwanz || 0) * 5, 86]], c, d);
  f.oval(x, 124, 38, 34, T); f.oval(x, 124, 36, 32, kugel(KZ.slice(0, 4), { raster: .8 })); f.oval(x, 128, 15, 26, T); f.oval(x, 128, 14, 25, kugel([F.katze4, F.katze5, F.papier2, F.papier]));
  for (const r of [-1, 1]) { f.form([[x + r * 38, y - 4], [x + r * 36, y - 42], [x + r * 9, y - 24]], T); f.form([[x + r * 35, y - 8], [x + r * 34, y - 36], [x + r * 13, y - 23]], r < 0 ? KZ[2] : KZ[1]); f.form([[x + r * 31, y - 14], [x + r * 31, y - 29], [x + r * 19, y - 22]], F.rosa); }
  f.oval(x, y, 41, 33, T); f.oval(x, y, 40, 32, kugel(KZ.slice(0, 4), { raster: .8, plus: .04 })); for (const [a, b, c] of [[-4, -30, 10], [4, -30, 10], [0, -31, 13]]) f.linie(x + a, y + b, x + a, y + b + c, KZ[0], 2); for (const r of [-1, 1]) for (const q of [0, 6]) f.linie(x + r * 40, y + 4 + q, x + r * 31, y + 5 + q, KZ[0], 2);
  f.oval(x - 7, y + 15, 10, 8, F.papier2); f.oval(x + 7, y + 15, 10, 8, F.papier2); f.oval(x, y + 19, 8, 6, F.papier2);
  const A = o.augen || 'auf'; for (const r of [-1, 1]) { const ax = x + r * 18, ay = y - 1; if (A === 'zu') { f.bogen([[ax - 9, ay], [ax, ay + 6], [ax + 9, ay]], T, 2); continue; } f.oval(ax, ay, 11, 11, T); f.oval(ax, ay, 10, 10, F.sAuge2); f.oval(ax, ay - 2, 9, 7, F.sAuge); const p = o.pupille ?? 6; f.oval(ax, ay, p, 8.5, F.sTinte); f.kasten(ax - 5, ay - 6, 4, 4, F.sWeiss); f.px(ax + 3, ay + 4, F.sWeiss); }
  f.form([[x - 4, y + 9], [x + 4, y + 9], [x, y + 13]], T); f.form([[x - 3, y + 9], [x + 3, y + 9], [x, y + 12]], F.rosa); if (o.miau) { f.oval(x, y + 21, 6, 6, T); f.oval(x, y + 21, 5, 5, F.haut0); f.oval(x, y + 24, 3, 2, F.rosa); f.px(x - 4, y + 17, F.weiss); f.px(x + 4, y + 17, F.weiss); f.kasten(x - 4, y + 16, 1, 3, F.weiss); f.kasten(x + 4, y + 16, 1, 3, F.weiss); } else { f.bogen([[x, y + 12], [x - 3, y + 18], [x - 9, y + 16]], T); f.bogen([[x, y + 12], [x + 3, y + 18], [x + 9, y + 16]], T); }
  for (const r of [-1, 1]) for (const q of [0, 1, 2]) f.linie(x + r * 15, y + 13 + q * 3, x + r * 50, y + 6 + q * 7, F.papier2);
  if (o.socke !== false) sockeGross(f, x, y - 33);
  return f;
}
function sockeGross(f, x, y) {                                           // wie eine Mütze auf dem Kopf, der Fuß hängt rechts herunter
  const fuss = [[x - 2, y - 14], [x + 24, y - 30], [x + 37, y - 2]], W = 25, rand = (i) => Math.round(Math.sqrt(1 - (i / (W + 4)) ** 2) * 9);
  f.bogen(fuss, T, 26); f.oval(x + 38, y + 6, 14, 15, T); f.oval(x - 2, y - 11, 23, 14, T); for (let i = -W; i <= W; i++) f.kasten(x + i, y - 9, 1, 14 + rand(i), T);
  f.bogen(fuss, F.papier, 22); f.oval(x + 38, y + 6, 12, 13, OR[2]); f.oval(x + 34, y - 6, 12, 8, F.papier); f.oval(x + 20, y - 21, 9, 6, OR[2]); f.oval(x + 19, y - 17, 12, 6, F.papier); f.oval(x - 2, y - 10, 21, 12, F.papier);
  for (let i = -W + 2; i <= W - 2; i++) { const r = rand(i); for (let j = -8; j < 3 + r; j++) { const k = j - r; f.px(x + i, y + j, k > -5 ? (i % 4 === 0 ? F.linie : F.papier) : (k > -9 && k <= -5) || (k > -15 && k <= -11) ? OR[2] : F.papier); } }
  f.bogen([[x + 25, y - 7], [x + 28, y - 13], [x + 24, y - 18]], F.linie, 2); f.bogen([[x - 18, y - 13], [x - 8, y - 20], [x + 4, y - 20]], F.weiss, 2);
}
/* Sicherungskasten von nahem, 132 × 120. an 0–1: Hebel hoch */
export function kastenGross(o = {}) {
  const f = new Flaeche(140, 124), an = o.an || 0; f.kasten(2, 2, 134, 118, T); f.kasten(4, 4, 130, 114, (x, y, i, j) => i < 3 || j < 3 ? F.weiss : i > 126 || j > 110 ? F.grau4 : F.linie); f.kasten(12, 11, 114, 25, T); f.kasten(14, 13, 110, 21, F.gold3); f.form([[34, 14], [21, 25], [29, 25], [23, 33], [39, 21], [30, 21], [37, 14]], T); schrift(f, 'Sicherungen', 45, 20, T);
  f.kasten(12, 43, 114, 66, T); f.kasten(14, 45, 110, 62, F.grau1); f.kasten(14, 72, 110, 8, F.grau2);
  for (let i = 0; i < 5; i++) { const x = 18 + i * 21, haupt = i === 2, hoch = haupt ? an : 1; f.kasten(x, 49, 19, 54, T); f.kasten(x + 1, 50, 17, 52, (a, b, k, j) => k < 2 ? F.weiss : k > 14 ? F.linie : F.papier); f.kasten(x + 4, 62, 11, 28, T); f.kasten(x + 5, 63, 9, 26, F.grau2); const hy = Math.round(mix(78, 64, hoch)); f.kasten(x + 3, hy, 13, 10, T); f.kasten(x + 4, hy + 1, 11, 8, (a, b, k, j) => haupt ? (j < 2 ? OR[4] : OR[2]) : (j < 2 ? F.grau3 : F.grau1)); f.kasten(x + 5, 53, 9, 4, (haupt ? an > .5 : true) ? F.sGruen : F.sRot); }
  return f;
}
/* Hand mit ausgestrecktem Zeigefinger, Fingerspitze bei (x, y), Ärmel kommt von unten rechts */
export function zeiger(f, x, y) {
  f.linie(x + 22, y + 40, x + 130, y + 274, T, 30); f.linie(x + 22, y + 40, x + 130, y + 274, OR[2], 26); f.linie(x + 14, y + 44, x + 119, y + 274, OR[1], 7); f.linie(x + 9, y + 47, x + 33, y + 35, T, 5); f.linie(x + 9, y + 47, x + 33, y + 35, OR[3], 3);
  f.linie(x + 2, y + 6, x + 9, y + 24, T, 12); f.oval(x + 16, y + 29, 13, 12, T); f.linie(x + 20, y + 16, x + 23, y + 22, T, 11); f.linie(x + 27, y + 19, x + 28, y + 26, T, 10);
  f.oval(x + 16, y + 29, 11, 10, kugel([HT[2], HT[3], HT[3], HT[4]])); f.linie(x + 2, y + 6, x + 9, y + 24, HT[3], 8); f.linie(x + 1, y + 4, x + 5, y + 16, HT[4], 3); f.linie(x + 20, y + 16, x + 23, y + 22, HT[3], 7); f.linie(x + 27, y + 19, x + 28, y + 26, HT[2], 6); f.linie(x + 15, y + 20, x + 17, y + 28, T); f.linie(x + 24, y + 17, x + 25, y + 25, T); f.linie(x + 4, y + 28, x + 12, y + 35, T, 9); f.linie(x + 5, y + 28, x + 13, y + 35, HT[3], 5);
}
