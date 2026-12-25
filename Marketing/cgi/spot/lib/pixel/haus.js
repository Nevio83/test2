// Das Haus im Querschnitt: Himmel und Dach, Wohnzimmer, Treppe, Keller, Erde. Ein Bild von 180 × 590 Punkten, die Kamera fährt darin senkrecht.
import { B, F, Flaeche, LEER, reihe, kugel, verlauf, neu, bildchen, zufall, punkt, eng } from './pixel.js';
const HOLZ = reihe('holz', 0, 5), PET = reihe('petrol', 0, 5), OR = reihe('orange', 1, 5), ST = reihe('stein', 0, 4), GR = reihe('gruen', 0, 4), GOLD = reihe('gold', 0, 4), BL = reihe('blau', 0, 4), T = F.tinte;
export const HAUS_H = 590;
export const RAUM = { dach: [94, 126], wohnen: [128, 206], treppe: [214, 322], keller: [330, 430] };        // oben, unten (unten = Boden)

function himmel(f) {
  f.kasten(0, 0, B, 128, verlauf([F.himmel0, F.himmel1, F.himmel2, F.himmel3], (x, y) => y / 128, 1));
  for (let i = 0; i < 46; i++) { const x = Math.floor(zufall(i, 1) * B), y = Math.floor(zufall(i, 2) * 110); f.px(x, y, zufall(i, 3) > .75 ? F.mond2 : F.himmel4); if (zufall(i, 4) > .9) { f.px(x - 1, y, F.himmel4); f.px(x + 1, y, F.himmel4); f.px(x, y - 1, F.himmel4); f.px(x, y + 1, F.himmel4); } }
  for (let i = 0; i < 5; i++) { const w = [34, 22, 28, 18, 30][i], x = [-8, 24, 138, 160, 120][i], y = [112, 118, 116, 108, 121][i]; for (let k = 0; k < 4; k++) f.oval(x + k * w / 4, y + (k % 2) * 2, w / 4, 4 + (k % 3), F.himmel2); }       // Wolken/Hügel am Horizont
}
function baum(f, x, y, g) { f.kasten(x - 1, y - 10, 3, 10, HOLZ[1]); f.oval(x, y - 16, g, g * .9, kugel([GR[0], GR[1], GR[1], GR[2]], { lx: -.7 })); }
function dach(f) {
  const s = 128, spitze = 96;
  f.kasten(128, 84, 13, 28, (x, y, i, j) => (j % 4 === 3 || (i + (Math.floor(j / 4) % 2) * 3) % 6 === 5) ? ST[1] : i > 8 ? ST[2] : ST[3]); f.kasten(126, 82, 17, 4, ST[1]); f.kasten(127, 82, 15, 2, ST[4]); f.rahmen(127, 84, 15, 28, T);
  for (let y = spitze; y < s; y++) { const h = (y - spitze) * 2.75 + 6; for (let x = Math.round(90 - h); x <= Math.round(90 + h); x++) { const r = Math.floor((y - spitze) / 4), q = (y - spitze) % 4, m = (x + (r % 2) * 4 + 400) % 8; f.px(x, y, m === 7 || q === 3 ? OR[0] : q === 0 ? (zufall(Math.floor((x + (r % 2) * 4) / 8), r) > .6 ? OR[3] : OR[2]) : OR[1]); } }
  f.kasten(84, spitze - 2, 13, 3, OR[0]); f.linie(90 - 6, spitze - 1, 90 - 94, s - 1, T); f.linie(90 + 6, spitze - 1, 90 + 94, s - 1, T);
  // rundes Dachfenster
  f.scheibe(62, 116, 7, T); f.scheibe(62, 116, 6, HOLZ[4]); f.scheibe(62, 116, 4, F.himmel3); f.kasten(58, 116, 9, 1, HOLZ[3]); f.kasten(62, 112, 1, 9, HOLZ[3]);
  f.kasten(0, 126, B, 2, T);
}
function ziegel(f, x0, y0, b, h, R = ST) {                              // Ziegelwand
  f.kasten(x0, y0, b, h, (x, y) => { const r = Math.floor(y / 6), q = y % 6, m = (x + (r % 2) * 7) % 14, z = zufall(Math.floor((x + (r % 2) * 7) / 14), r); if (q === 5 || m === 13) return R[0]; const g = z > .82 ? 3 : z > .35 ? 2 : 1; return q === 0 && m < 12 ? R[Math.min(4, g + 1)] : R[g]; });
}
function balken(f, y, h = 8) { f.kasten(0, y, B, h, (x, yy, i, j) => j === 0 ? HOLZ[4] : j === 1 ? HOLZ[3] : j === h - 1 ? T : (x % 30 === 0) ? HOLZ[0] : (zufall(Math.floor(x / 5), yy) > .8 ? HOLZ[1] : HOLZ[2])); f.kasten(0, y - 1, B, 1, T); }

function wohnzimmer(f) {
  const [o, u] = RAUM.wohnen;
  f.kasten(0, o, B, u - o, (x, y) => (Math.floor(x / 6) % 2 ? PET[3] : PET[2]));                                // gestreifte Tapete
  for (let x = 3; x < B; x += 12) for (let y = o + 6; y < u - 18; y += 14) { f.px(x + 6, y, PET[4]); f.px(x + 5, y + 1, PET[4]); f.px(x + 7, y + 1, PET[4]); f.px(x + 6, y + 2, PET[4]); }
  f.kasten(0, o, B, 3, (x, y, i, j) => j === 2 ? T : HOLZ[j ? 3 : 4]);
  f.kasten(0, u - 16, B, 16, (x, y, i, j) => j === 0 ? HOLZ[5] : j === 1 ? T : (x % 15 === 0) ? HOLZ[1] : j < 4 ? HOLZ[4] : HOLZ[3]); f.kasten(0, u - 3, B, 3, (x, y, i, j) => j === 0 ? T : HOLZ[2]);   // Holzverkleidung
  // Fenster mit Mond
  const fx = 74, fy = o + 12; f.kasten(fx - 3, fy - 3, 38, 38, T); f.kasten(fx - 2, fy - 2, 36, 36, HOLZ[5]); f.kasten(fx, fy, 32, 32, F.sNacht2); f.kasten(fx, fy, 32, 32, verlauf([F.sNacht, F.sNacht2, F.sNacht2], (x, y) => (y - fy) / 32));
  f.scheibe(fx + 21, fy + 9, 5, F.sMond); f.scheibe(fx + 23, fy + 8, 4, F.sNacht2); for (const [x, y] of [[4, 5], [9, 14], [27, 20], [14, 4], [5, 24]]) f.px(fx + x, fy + y, F.sBlau); f.kasten(fx + 15, fy, 2, 32, HOLZ[4]); f.kasten(fx, fy + 15, 32, 2, HOLZ[4]); f.kasten(fx - 5, fy + 34, 42, 4, T); f.kasten(fx - 4, fy + 34, 40, 2, HOLZ[5]);
  // Vorhänge
  for (const [vx, r] of [[fx - 9, 1], [fx + 31, -1]]) { f.kasten(vx, fy - 5, 10, 43, (x, y, i, j) => { const w = Math.floor((r > 0 ? i : 9 - i) / 2); return j > 34 + w ? LEER : [OR[2], OR[1], OR[2], OR[3], OR[1]][w]; }); } f.kasten(fx - 12, fy - 7, 56, 3, T); f.kasten(fx - 11, fy - 7, 54, 1, GOLD[2]);
  // Bilder über dem Sofa
  bildrahmen(f, 25, o + 10, 18, 15, 'berge'); bildrahmen(f, 48, o + 15, 12, 14, 'katze');
  // Tür zur Kellertreppe
  const tx = 143, ty = u - 56; f.kasten(tx - 4, ty - 4, 34, 60, T); f.kasten(tx - 3, ty - 3, 32, 59, HOLZ[5]); f.kasten(tx - 1, ty - 1, 28, 57, T); f.kasten(tx, ty, 26, 56, (x, y, i, j) => (i === 0 || i === 25) ? HOLZ[2] : HOLZ[3]); for (const [py, ph] of [[5, 18], [29, 21]]) { f.kasten(tx + 4, ty + py, 18, ph, HOLZ[1]); f.kasten(tx + 5, ty + py + 1, 17, ph - 1, HOLZ[4]); f.kasten(tx + 6, ty + py + 2, 15, ph - 3, HOLZ[3]); } f.kasten(tx + 21, ty + 27, 3, 3, GOLD[3]); f.px(tx + 22, ty + 29, GOLD[1]);
}
function bildrahmen(f, x, y, b, h, was) {
  f.kasten(x - 2, y - 2, b + 4, h + 4, T); f.kasten(x - 1, y - 1, b + 2, h + 2, GOLD[2]); f.kasten(x, y, b, h, was === 'berge' ? BL[4] : F.papier2);
  if (was === 'berge') { f.form([[x, y + h - 1], [x + 6, y + 5], [x + 11, y + h - 1]], BL[2]); f.form([[x + 6, y + h - 1], [x + 12, y + 7], [x + b - 1, y + h - 1]], BL[1]); f.px(x + 6, y + 5, F.weiss); f.kasten(x, y + h - 3, b, 3, GR[2]); f.scheibe(x + b - 4, y + 3, 1.5, F.gold3); }
  else { f.oval(x + 6, y + 9, 4, 3.4, F.katze2); f.form([[x + 2, y + 7], [x + 3, y + 3], [x + 5, y + 6]], F.katze2); f.form([[x + 7, y + 6], [x + 9, y + 3], [x + 10, y + 7]], F.katze2); f.px(x + 4, y + 9, F.sAuge); f.px(x + 8, y + 9, F.sAuge); }
}
function treppe(f) {
  const [o, u] = RAUM.treppe; ziegel(f, 0, o, B, u - o, [F.stein0, F.stein1, F.stein2, F.stein3, F.stein4]);
  f.kasten(0, o, B, 4, (x, y, i, j) => j === 3 ? T : ST[1]);
  // Podest rechts, Stufen nach links unten
  for (let i = 0; i <= 8; i++) { const x = 136 - i * 12, y = 258 + i * 8; f.kasten(x, y, i ? 12 : 44, u - y + 8, (xx, yy, a, b) => b === 0 ? HOLZ[5] : b === 1 ? HOLZ[4] : b === 2 ? HOLZ[2] : b === 3 ? T : null); f.kasten(x, y + 3, i ? 12 : 44, u - y + 5, (xx, yy, a, b) => b === 0 ? T : (yy % 7 === 0) ? F.holz0 : (zufall(Math.floor(xx / 9), Math.floor(yy / 7)) > .7 ? HOLZ[1] : F.holz0 + 1)); }
  // Geländer
  for (let i = 0; i <= 8; i++) { const x = 140 - i * 12, y = 258 + i * 8; if (i % 2 === 0) { f.kasten(x, y - 21, 2, 21, HOLZ[1]); f.px(x, y - 21, HOLZ[3]); } } for (let q = 0; q < 2; q++) f.linie(142, 236 + q, 42, 303 + q, q ? HOLZ[2] : HOLZ[4]);
  // Schrank unter der Treppe
  const sx = 128, sy = 288; f.kasten(sx, sy, 34, 34, T); f.kasten(sx + 1, sy + 1, 32, 33, HOLZ[3]); for (let i = 0; i < 2; i++) { f.kasten(sx + 3 + i * 15, sy + 4, 13, 27, HOLZ[2]); f.kasten(sx + 4 + i * 15, sy + 5, 11, 25, HOLZ[4]); f.kasten(sx + 5 + i * 15, sy + 6, 9, 23, HOLZ[3]); } f.kasten(sx + 14, sy + 17, 2, 3, GOLD[3]); f.kasten(sx + 19, sy + 17, 2, 3, GOLD[3]);
  // Bild und Lampe an der Wand
  f.kasten(94, 224, 3, 5, T); f.oval(95, 233, 5, 4, T); f.oval(95, 233, 4, 3, F.gold1); f.kasten(92, 235, 7, 2, F.gold4);
  bildrahmen(f, 50, 236, 14, 16, 'berge'); spinnweben(f, 0, o + 4, 1);
}
function spinnweben(f, x, y, r) { const c = F.grau4; for (const [dx, dy] of [[20, 2], [14, 12], [3, 18]]) f.linie(x, y, x + dx * r, y + dy, c); f.bogen([[x + 9 * r, y + 1], [x + 7 * r, y + 4], [x + 6 * r, y + 5]], c); f.bogen([[x + 6 * r, y + 5], [x + 3 * r, y + 6], [x + 1 * r, y + 9]], c); f.bogen([[x + 16 * r, y + 2], [x + 12 * r, y + 7], [x + 11 * r, y + 9]], c); f.bogen([[x + 11 * r, y + 9], [x + 5 * r, y + 11], [x + 2 * r, y + 15]], c); }
function glas(f, x, y, i) { const R = [[OR[0], OR[1], OR[2], OR[3]], [GR[0], GR[1], GR[2], GR[3]], [F.rot1, F.rot1, F.rot2, OR[3]], [GOLD[0], GOLD[1], GOLD[2], GOLD[3]], [F.haar1, F.haar2, F.haar3, F.haar4]][i % 5]; f.kasten(x, y - 11, 9, 11, T); f.kasten(x + 1, y - 9, 7, 8, (xx, yy, a, b) => a === 1 ? F.weiss : a < 4 ? R[2] : a === 6 ? R[0] : R[1]); f.kasten(x, y - 13, 9, 3, T); f.kasten(x + 1, y - 12, 7, 2, i % 2 ? F.papier2 : F.rot2); }
function keller(f) {
  const [o, u] = RAUM.keller; f.kasten(0, o, B, u - o, (x, y) => { const r = Math.floor((y - o) / 12), q = (y - o) % 12, m = (x + (r % 2) * 13) % 26, z = zufall(Math.floor((x + (r % 2) * 13) / 26), r, 7); if (q === 11 || m === 25) return F.stein1; if (q === 0 || m === 0) return F.putz2; return z > .75 ? F.putz2 : z > .25 ? F.putz1 : (zufall(x, y) > .93 ? F.stein2 : F.stein3); });
  f.kasten(0, o, B, 5, (x, y, i, j) => j === 4 ? T : j === 0 ? HOLZ[1] : HOLZ[2]);
  f.kasten(0, u - 1, B, 9, (x, y, i, j) => j === 0 ? T : j === 1 ? F.putz3 : j < 7 ? (zufall(Math.floor(x / 3), j) > .85 ? F.grau3 : F.putz1) : F.stein1);
  // Rohre
  f.kasten(0, o + 10, B, 5, (x, y, i, j) => [T, F.grau4, F.grau3, F.grau2, T][j]); for (const x of [30, 78, 128]) { f.kasten(x, o + 8, 6, 9, T); f.kasten(x + 1, o + 9, 4, 7, (a, b, i) => [F.grau4, F.grau4, F.grau3, F.grau2][i]); } f.kasten(120, o + 15, 5, 47, (x, y, i) => [T, F.grau4, F.grau3, F.grau2, T][i]);
  // Regal mit Einmachgläsern
  for (const [y, n] of [[u - 58, 0], [u - 36, 5]]) { f.kasten(40, y, 48, 4, (x, yy, i, j) => j === 3 ? T : j ? HOLZ[3] : HOLZ[5]); f.rahmen(39, y - 1, 50, 6, T); for (let i = 0; i < 4; i++) glas(f, 42 + i * 11 + (n ? 2 : 0), y - 1, i + n); f.kasten(43, y + 5, 3, 5, T); f.kasten(82, y + 5, 3, 5, T); }
  // Kisten links am Fuß der Treppe
  kiste(f, 4, u - 21, 22, 20); kiste(f, 8, u - 36, 17, 15); spinnweben(f, B - 1, o + 5, -1);
}
function kiste(f, x, y, b, h) { f.kasten(x, y, b, h, T); f.kasten(x + 1, y + 1, b - 2, h - 2, (xx, yy, i, j) => j < 2 ? HOLZ[5] : i < b / 2 - 2 || i > b / 2 ? HOLZ[4] : HOLZ[5]); f.kasten(x + Math.floor(b / 2) - 2, y + 1, 4, Math.floor(h / 2), F.papier2); f.linie(x + 1, y + h - 5, x + b - 2, y + h - 5, HOLZ[3]); }
export function waschmaschine(f, x, y) {                                // Unterkante y
  f.kasten(x, y - 34, 32, 34, T); f.kasten(x + 1, y - 33, 30, 32, (xx, yy, i, j) => j < 1 ? F.weiss : i > 27 ? F.linie : F.papier); f.kasten(x + 1, y - 26, 30, 1, F.grau4); f.kasten(x + 3, y - 31, 9, 4, F.grau4); f.kasten(x + 4, y - 30, 7, 2, F.papier2); f.scheibe(x + 24, y - 30, 2, F.grau3); f.px(x + 24, y - 31, F.weiss); f.kasten(x + 16, y - 30, 3, 2, F.sOrange2);
  f.scheibe(x + 16, y - 13, 10, T); f.scheibe(x + 16, y - 13, 9, F.grau4); f.scheibe(x + 16, y - 13, 7, T); f.oval(x + 16, y - 13, 6, 6, kugel([BL[0], BL[1], BL[1], BL[2], BL[3]], { lx: -.6, ly: -.7 })); f.kasten(x + 12, y - 17, 3, 1, F.weiss); f.kasten(x + 11, y - 16, 1, 2, F.weiss); f.kasten(x + 26, y - 14, 2, 4, F.grau2);
}
export function sicherungskasten(f, x, y, an) {                         // klein, an der Kellerwand
  f.kasten(x, y, 24, 30, T); f.kasten(x + 1, y + 1, 22, 28, (xx, yy, i, j) => i < 2 || j < 2 ? F.papier : F.grau4); f.kasten(x + 4, y + 4, 16, 8, T); f.kasten(x + 5, y + 5, 14, 6, F.gold3); f.form([[x + 13, y + 5], [x + 9, y + 8], [x + 12, y + 8], [x + 11, y + 10], [x + 15, y + 7], [x + 12, y + 7]], T);
  f.kasten(x + 4, y + 15, 16, 10, F.grau1); for (let i = 0; i < 4; i++) { f.kasten(x + 5 + i * 4, y + 16, 3, 8, F.papier2); f.kasten(x + 5 + i * 4, y + (an || i !== 1 ? 17 : 20), 3, 3, i === 1 ? F.orange3 : T); } f.kasten(x + 10, y + 26, 3, 2, an ? F.sGruen : F.sRot);
}
function erde(f) {
  const o = RAUM.keller[1] + 8; f.kasten(0, o, B, HAUS_H - o, (x, y) => { const z = zufall(Math.floor(x / 2), Math.floor(y / 2), 3), t = eng((y - o) / 60); return z > .95 ? F.erde3 : z > .82 ? F.erde2 : punkt(x, y) < t ? F.erde0 : F.erde1; }); f.kasten(0, o, B, 2, F.erde3);
  // Dinosaurier-Schädel und Knochen als Fundstück
  const x = 118, y = o + 20; f.oval(x, y, 13, 9, F.knochen); f.kasten(x - 26, y - 1, 18, 7, F.knochen); f.scheibe(x + 3, y - 2, 3, F.erde0); f.kasten(x - 22, y + 1, 2, 2, F.erde0); for (let i = 0; i < 6; i++) f.kasten(x - 25 + i * 4, y + 6, 2, 3, F.knochen); f.kasten(x - 24, y + 10, 20, 3, F.knochen); for (let i = 0; i < 5; i++) f.oval(x + 22 + i * 7, y + 3 + i, 2.4, 3.4, F.knochen);
  for (const [a, b, r] of [[20, o + 26, 5], [46, o + 14, 4], [60, o + 44, 7], [150, o + 50, 6]]) f.oval(a, b, r, r * .7, kugel([F.erde2, F.erde3, F.stein3, F.stein4]));
}
export function haus() {
  const f = new Flaeche(B, HAUS_H, F.himmel1); himmel(f); baum(f, 8, 126, 9); baum(f, 172, 126, 11); dach(f); wohnzimmer(f); balken(f, 206); treppe(f); balken(f, 322); keller(f); erde(f);
  // Durchgang links von der Treppe in den Keller
  f.kasten(6, 321, 30, 10, F.stein0); f.kasten(4, 320, 2, 11, HOLZ[4]); f.kasten(36, 320, 2, 11, HOLZ[4]);
  return f;
}

/* ---------- Möbel, die sich ändern ---------- */
export function sofa(f, x, y) {                                         // Unterkante y, 54 breit
  f.kasten(x + 3, y - 25, 48, 22, T); f.kasten(x + 4, y - 24, 46, 20, (xx, yy, i, j) => j < 2 ? OR[4] : (i === 22 || i === 23) ? OR[0] : punkt(xx, yy) < j / 26 ? OR[1] : OR[2]);
  f.kasten(x + 3, y - 12, 48, 9, T); f.kasten(x + 4, y - 11, 46, 7, (xx, yy, i, j) => j === 0 ? OR[4] : i === 23 ? OR[0] : j < 4 ? OR[3] : OR[2]);
  for (const a of [0, 46]) { f.kasten(x + a, y - 18, 8, 16, T); f.kasten(x + a + 1, y - 17, 6, 14, (xx, yy, i, j) => j < 2 ? OR[4] : i > 3 ? OR[1] : OR[2]); } for (const a of [3, 47]) f.kasten(x + a, y - 3, 4, 3, HOLZ[1]);
}
export function stehlampe(f, x, y, an) { f.kasten(x - 1, y - 50, 2, 48, T); f.kasten(x - 6, y - 3, 12, 3, T); f.kasten(x - 5, y - 3, 10, 1, GOLD[2]); f.form([[x - 6, y - 64], [x + 5, y - 64], [x + 10, y - 49], [x - 11, y - 49]], T); f.form([[x - 5, y - 63], [x + 4, y - 63], [x + 8, y - 50], [x - 9, y - 50]], an ? (xx, yy) => punkt(xx, yy) < (yy - y + 63) / 12 ? F.sCreme : F.sGelb : F.papier2); }
export function fernseher(f, x, y, an, t) {
  f.kasten(x - 3, y - 14, 44, 14, T); f.kasten(x - 2, y - 13, 42, 11, (xx, yy, i, j) => j < 1 ? HOLZ[5] : (i === 20 || i === 21) ? HOLZ[1] : HOLZ[3]); f.kasten(x + 14, y - 8, 3, 2, GOLD[3]); f.kasten(x + 21, y - 8, 3, 2, GOLD[3]);
  f.kasten(x, y - 42, 38, 28, T); f.kasten(x + 1, y - 41, 36, 26, F.grau1); f.kasten(x + 3, y - 39, 28, 22, T); f.kasten(x + 32, y - 37, 3, 3, F.grau3); f.kasten(x + 32, y - 32, 3, 3, F.grau3); f.linie(x + 12, y - 43, x + 6, y - 50, F.grau3); f.linie(x + 20, y - 43, x + 27, y - 51, F.grau3);
  if (an) { const q = Math.floor(t * 8), sx = x + 4, sy = y - 38; f.kasten(sx, sy, 26, 20, F.sTv1); f.kasten(sx, sy + 15, 26, 5, F.sGruen); f.kasten(sx + 17, sy + 9, 5, 6, F.sOrange2); const hx = sx + 4 + (q % 6), hy = sy + 11 - [0, 3, 5, 5, 3, 0][q % 6]; f.kasten(hx, hy, 3, 4, F.sOrange); f.kasten(hx, hy - 2, 3, 2, F.sCreme); f.kasten(sx + 3, sy + 2, 6, 2, F.sTv2); f.kasten(sx + 13, sy + 4, 7, 2, F.sTv2); }
}
