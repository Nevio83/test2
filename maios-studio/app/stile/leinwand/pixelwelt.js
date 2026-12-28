// Schauplätze für das Pixel-Spiel: 180 × 320 Punkte, die Figur steht auf y = 206, darunter liegt das Textfenster.
// Jeder Ort: { bild(gut, nacht) → Flaeche, licht(L, gut, t, o), leben(w, ui, t, gut, o) → bewegte Dinge, platz: wo Gegner und Produkt stehen (Unterkante) }.
// gut = Problem gelöst. o: eigen (das Problem gehört zum Ort: platter Reifen, dunkle Fugen), nacht, schild (Tafel am Bahnsteig), gegner, grund, produkt.
import { B, H, F, LEER, Flaeche, reihe, kugel, verlauf, zufall, punkt, eng, schrift } from '/Marketing/cgi/spot/lib/pixel/pixel.js';
import { haus, stehlampe, fernseher, sofa } from '/Marketing/cgi/spot/lib/pixel/haus.js';
import { katzeKlein, kopf } from '/Marketing/cgi/spot/lib/pixel/figur.js';

const T = F.tinte, OR = reihe('orange', 1, 5), PET = reihe('petrol', 0, 5), HOLZ = reihe('holz', 0, 5), GOLD = reihe('gold', 0, 4), BL = reihe('blau', 0, 4), GR = reihe('gruen', 0, 4), GRAU = reihe('grau', 1, 4);
export const BODEN = 206, DECKE = 131;
const takt = (t, je) => Math.floor(t * je);

/** Haus mit Himmel, Dach und Dielen, nur das Zimmer ist neu eingerichtet. */
let HAUS;
function zimmer(richte) {
  HAUS ||= haus();
  const f = new Flaeche(B, H);
  f.d.set(HAUS.d.subarray(0, B * H));
  richte(f);
  return f;
}
const leiste = (f, y = DECKE - 3) => f.kasten(0, y, B, 3, (x, yy, i, j) => (j === 2 ? T : HOLZ[j ? 3 : 4]));
const brett = (f, x, y, b, h, R = HOLZ, k = 3) => { f.kasten(x, y, b, h, T); f.kasten(x + 1, y + 1, b - 2, h - 2, (xx, yy, i, j) => (j === 0 ? R[Math.min(R.length - 1, k + 2)] : j === h - 3 ? R[k - 1] : zufall(Math.floor(xx / 7), yy, 5) > .8 ? R[k - 1] : R[k])); };
function fenster(f, x, y, b, h, himmel) { f.kasten(x - 3, y - 3, b + 6, h + 6, T); f.kasten(x - 2, y - 2, b + 4, h + 4, HOLZ[5]); f.kasten(x, y, b, h, himmel); f.kasten(x + (b >> 1) - 1, y, 2, h, HOLZ[4]); f.kasten(x, y + (h >> 1) - 1, b, 2, HOLZ[4]); f.kasten(x - 4, y + h + 2, b + 8, 3, T); f.kasten(x - 3, y + h + 2, b + 6, 1, HOLZ[5]); }

// ---------- Bad ----------
function bad(gut) {
  return zimmer((f) => {
    const dreck = (x, y) => !gut && x > 84 && y > 139 && zufall(Math.floor(x / 12), Math.floor((y - DECKE) / 10), 3) > .12;
    f.kasten(0, DECKE, B, 62, (x, y) => {
      const i = x % 12, j = (y - DECKE) % 10, r = Math.floor((y - DECKE) / 10), z = zufall(Math.floor(x / 12), r, 8);
      if (i === 11 || j === 9) return dreck(x, y) ? (zufall(x, y) > .3 ? F.schatten : F.stein1) : F.papier;
      if (dreck(x, y) && (i > 8 || j > 7) && zufall(x, y, 2) > .6) return F.stein1;
      if (r === 2) return i === 1 || j === 1 ? OR[4] : z > .5 ? OR[2] : OR[3];
      return i === 1 && j < 4 || j === 1 && i < 6 ? F.weiss : z > .6 ? PET[4] : PET[5];
    });
    leiste(f);
    f.kasten(0, 192, B, 14, (x, y, i, j) => (j === 0 ? T : (Math.floor((x + j * .6) / 13) + Math.floor(j / 7)) % 2 ? F.papier2 : PET[2]));
    // Spiegel und Waschbecken
    f.kasten(12, 138, 26, 28, T); f.kasten(13, 139, 24, 26, GOLD[2]); f.kasten(15, 141, 20, 22, (x, y, i, j) => ((i + j) % 19 < 4 ? F.weiss : BL[4])); f.px(13, 139, GOLD[4]);
    f.kasten(22, 180, 7, 20, T); f.kasten(23, 180, 5, 20, (x, y, i) => (i > 3 ? F.linie : F.papier)); f.form([[8, 172], [42, 172], [36, 183], [14, 183]], T); f.form([[10, 173], [40, 173], [35, 181], [15, 181]], (x, y) => (y < 175 ? F.weiss : punkt(x, y) < (y - 174) / 9 ? F.linie : F.papier)); f.kasten(23, 164, 3, 9, F.grau3); f.kasten(23, 164, 8, 3, F.grau4); f.px(24, 164, F.weiss);
    // Handtuch
    f.kasten(48, 150, 18, 2, GOLD[1]); f.kasten(50, 151, 14, 24, T); f.kasten(51, 152, 12, 22, (x, y, i, j) => (j === 16 || j === 18 ? F.papier : i > 9 ? OR[1] : OR[2]));
    // Wanne mit Brause und Ente
    f.linie(171, 176, 171, 141, F.grau3, 2); f.linie(171, 141, 160, 141, F.grau3, 2); f.form([[153, 143], [165, 143], [162, 139], [156, 139]], T); f.form([[155, 142], [163, 142], [161, 140], [157, 140]], F.grau4);
    f.form([[98, 174], [178, 174], [172, 201], [106, 201]], T); f.form([[101, 178], [175, 178], [170, 199], [108, 199]], (x, y) => (punkt(x, y) < (y - 180) / 26 ? F.linie : x > 162 ? F.linie : F.weiss)); f.kasten(95, 172, 85, 6, T); f.kasten(96, 173, 84, 4, (x, y, i, j) => (j < 1 ? F.weiss : j > 2 ? F.linie : F.papier)); for (const x of [112, 162]) { f.kasten(x, 200, 7, 5, T); f.kasten(x + 1, 200, 5, 4, GOLD[2]); }
    f.oval(118, 169, 6, 4, T); f.oval(118, 169, 5, 3, GOLD[3]); f.scheibe(122, 164, 4, T); f.scheibe(122, 164, 3, GOLD[3]); f.px(123, 163, T); f.kasten(126, 164, 3, 2, OR[3]); f.px(115, 168, GOLD[2]); f.px(116, 169, GOLD[2]);
  });
}

// ---------- Küche ----------
function kueche() {
  return zimmer((f) => {
    f.kasten(0, DECKE, B, 62, (x, y) => { const i = (x + (Math.floor((y - DECKE) / 7) % 2) * 6) % 12, j = (y - DECKE) % 7; return i === 11 || j === 6 ? PET[4] : zufall(Math.floor(x / 12), Math.floor(y / 7)) > .8 ? F.papier2 : F.papier; });
    leiste(f);
    f.kasten(0, 192, B, 14, (x, y, i, j) => (j === 0 ? T : (Math.floor((x + j) / 11) + Math.floor(j / 7)) % 2 ? OR[1] : F.papier2));
    fenster(f, 12, 141, 30, 30, verlauf([F.himmel2, F.himmel3, F.himmel4, F.rosa], (x, y) => (y - 141) / 30));
    // Hängeschrank und Bord mit Gläsern
    for (const x of [96, 124, 152]) { brett(f, x, 131, 28, 18, HOLZ, 3); f.rahmen(x + 4, 135, 20, 10, HOLZ[2]); f.kasten(x + 13, 141, 2, 2, GOLD[3]); }
    // Zeile mit Herd
    f.kasten(84, 174, B - 84, 32, T); f.kasten(85, 178, B - 85, 27, (x, y, i) => (i % 30 === 29 ? T : PET[2])); for (const x of [88, 148]) { f.rahmen(x, 181, 24, 20, PET[1]); f.kasten(x + 10, 184, 5, 2, GOLD[3]); } f.kasten(82, 172, B - 82, 6, T); f.kasten(83, 173, B - 83, 4, (x, y, i, j) => (j ? HOLZ[4] : HOLZ[5]));
    f.kasten(115, 178, 30, 27, T); f.kasten(116, 179, 28, 25, (x, y, i, j) => (j < 6 ? F.linie : F.papier)); for (let i = 0; i < 4; i++) f.scheibe(120 + i * 7, 182, 1.6, T); f.kasten(119, 187, 22, 14, T); f.kasten(120, 188, 20, 12, (x, y, i, j) => (punkt(x, y) < j / 14 ? F.orange4 : OR[2])); f.kasten(121, 189, 6, 1, OR[4]);
    f.kasten(120, 158, 24, 14, T); f.kasten(121, 160, 22, 12, (x, y, i) => (i < 3 ? OR[4] : i > 17 ? OR[1] : OR[2])); f.kasten(118, 157, 28, 3, T); f.kasten(119, 158, 26, 1, OR[4]); f.kasten(116, 163, 4, 3, T); f.kasten(144, 163, 4, 3, T);
    // Messerblock und Flasche
    f.form([[152, 172], [154, 158], [163, 160], [163, 172]], T); f.form([[153, 171], [155, 160], [162, 161], [162, 171]], HOLZ[4]); for (const x of [156, 159]) f.linie(x, 159, x - 1, 154, T, 2); f.kasten(92, 156, 8, 16, T); f.kasten(93, 158, 6, 13, (x, y, i) => (i < 2 ? GR[3] : GR[2])); f.kasten(94, 151, 4, 6, T); f.kasten(95, 152, 2, 5, HOLZ[4]);
    f.linie(66, DECKE, 66, 144, T); f.form([[56, 153], [76, 153], [71, 144], [61, 144]], T); f.form([[58, 152], [74, 152], [70, 145], [62, 145]], OR[3]); f.kasten(60, 153, 12, 2, F.sCreme);
  });
}

// ---------- Wohnzimmer, drei Einrichtungen ----------
function buero() {
  return zimmer((f) => {
    // Schreibtisch vor dem Fenster, Regal rechts
    f.kasten(64, 182, 54, 4, T); f.kasten(65, 183, 52, 2, HOLZ[5]); for (const x of [67, 111]) { f.kasten(x, 186, 4, 20, T); f.kasten(x + 1, 186, 2, 19, HOLZ[3]); } f.kasten(98, 186, 16, 15, T); f.kasten(99, 187, 14, 13, (x, y, i, j) => (j === 6 ? T : HOLZ[3])); f.kasten(105, 189, 3, 2, GOLD[3]); f.kasten(105, 196, 3, 2, GOLD[3]);
    f.kasten(104, 172, 8, 10, T); f.kasten(105, 173, 6, 8, OR[2]); for (const [x, h] of [[105, 7], [107, 9], [109, 6]]) f.kasten(x, 173 - h, 1, h, GOLD[3]);
  });
}
const sofaraum = () => zimmer(() => {});

// ---------- Schlafzimmer ----------
function schlafen() {
  return zimmer((f) => {
    f.kasten(0, DECKE, B, 75, (x, y) => (Math.floor(x / 9) % 2 ? BL[2] : BL[1]));
    for (let x = 4; x < B; x += 18) for (let y = DECKE + 8; y < 186; y += 16) { f.px(x, y, BL[4]); f.px(x - 1, y, BL[3]); f.px(x + 1, y, BL[3]); f.px(x, y - 1, BL[3]); f.px(x, y + 1, BL[3]); }
    leiste(f);
    f.kasten(0, 192, B, 14, (x, y, i, j) => (j === 0 ? T : x % 17 === 0 ? HOLZ[1] : zufall(Math.floor(x / 6), y) > .85 ? HOLZ[2] : HOLZ[3])); f.oval(112, 200, 40, 4, OR[1]); f.oval(112, 200, 36, 3, OR[2]);
    fenster(f, 92, 142, 30, 30, verlauf([F.sNacht, F.sNacht2, F.sNacht2], (x, y) => (y - 142) / 30)); f.scheibe(112, 151, 5, F.sMond); f.scheibe(114, 150, 4, F.sNacht2); for (const [x, y] of [[97, 147], [102, 160], [117, 166], [95, 168]]) f.px(x, y, F.sBlau);
    // Bett, von der Seite; die Decke liegt vor der Figur und wird deshalb getrennt gemalt
    f.kasten(4, 160, 7, 46, T); f.kasten(5, 161, 5, 44, HOLZ[4]); f.kasten(76, 178, 6, 28, T); f.kasten(77, 179, 4, 26, HOLZ[4]); f.kasten(10, 189, 67, 12, T); f.kasten(11, 190, 65, 10, (x, y, i, j) => (j < 5 ? F.papier : HOLZ[3])); f.oval(20, 183, 9, 7, T); f.oval(20, 183, 8, 6, kugel([F.linie, F.papier2, F.weiss]));
    // Kommode, auf der später die Lampe steht
    f.kasten(134, 178, 38, 28, T); f.kasten(135, 179, 36, 26, (x, y, i, j) => (j < 2 ? HOLZ[5] : j === 13 ? T : HOLZ[3])); for (const y of [185, 198]) f.kasten(150, y, 6, 2, GOLD[3]);
  });
}
function bettdecke(f) { f.form([[24, 184], [70, 186], [78, 190], [78, 200], [22, 200]], T); f.form([[25, 186], [69, 187], [77, 191], [77, 199], [23, 199]], (x, y) => ((x + y) % 14 < 2 ? OR[3] : punkt(x, y) < (y - 188) / 16 ? OR[1] : OR[2])); f.kasten(24, 184, 12, 5, T); f.kasten(25, 185, 11, 3, F.weiss); }

// ---------- Garage ----------
function garage() {
  return zimmer((f) => {
    f.kasten(0, DECKE, B, 62, (x, y) => { const r = Math.floor((y - DECKE) / 7), j = (y - DECKE) % 7, i = (x + (r % 2) * 8) % 16, z = zufall(Math.floor((x + (r % 2) * 8) / 16), r, 4); return i === 15 || j === 6 ? F.putz1 : j === 0 ? F.putz3 : z > .8 ? F.putz1 : F.putz2; });
    leiste(f);
    f.kasten(0, 193, B, 13, (x, y, i, j) => (j === 0 ? T : j === 1 ? F.grau4 : zufall(Math.floor(x / 4), y) > .9 ? F.grau2 : F.grau3));
    // Lochwand mit Werkzeug
    f.kasten(6, 137, 62, 32, T); f.kasten(7, 138, 60, 30, (x, y, i, j) => (i % 5 === 2 && j % 5 === 2 ? HOLZ[2] : HOLZ[4]));
    f.linie(15, 144, 15, 162, HOLZ[1], 3); f.kasten(10, 141, 11, 6, T); f.kasten(11, 142, 9, 4, F.grau4); // Hammer
    f.linie(28, 146, 28, 161, F.grau3, 3); f.scheibe(28, 144, 4, T); f.scheibe(28, 144, 3, F.grau4); f.kasten(27, 139, 3, 4, HOLZ[4]); f.scheibe(28, 163, 3, T); f.scheibe(28, 163, 2, F.grau4); // Schlüssel
    f.form([[36, 142], [60, 142], [60, 150], [37, 146]], T); f.form([[37, 143], [59, 143], [59, 148], [38, 145]], F.grau4); f.kasten(55, 141, 8, 10, OR[2]); f.kasten(57, 144, 3, 4, HOLZ[4]); // Säge
    f.linie(42, 154, 42, 164, OR[2], 3); f.linie(42, 150, 42, 154, F.grau3); f.linie(50, 154, 50, 164, PET[3], 3); f.linie(50, 150, 50, 154, F.grau3);
    // Regalbrett mit Farbdosen
    f.kasten(120, 152, 54, 4, T); f.kasten(121, 153, 52, 2, HOLZ[5]); for (const [x, c, d] of [[124, OR[2], OR[4]], [138, PET[2], PET[4]], [152, GOLD[2], GOLD[4]]]) { f.kasten(x, 140, 12, 12, T); f.kasten(x + 1, 142, 10, 9, (xx, y, i) => (i < 2 ? d : c)); f.kasten(x + 1, 141, 10, 1, F.grau4); } f.kasten(166, 143, 7, 9, T); f.kasten(167, 144, 5, 7, F.rot2);
    f.linie(94, DECKE, 94, 138, T); f.form([[84, 143], [104, 143], [99, 138], [89, 138]], T); f.form([[86, 142], [102, 142], [98, 139], [90, 139]], PET[3]);
  });
}
function werkbank(f, x, y) {
  brett(f, x, y - 30, 70, 6); for (const a of [4, 58]) { f.kasten(x + a, y - 24, 7, 24, T); f.kasten(x + a + 1, y - 24, 5, 23, (xx, yy, i) => (i > 3 ? HOLZ[2] : HOLZ[3])); }
  f.kasten(x + 16, y - 24, 38, 12, T); f.kasten(x + 17, y - 23, 36, 10, HOLZ[3]); f.kasten(x + 32, y - 19, 7, 2, GOLD[3]);
  f.kasten(x + 14, y - 12, 22, 12, T); f.kasten(x + 15, y - 11, 20, 10, (xx, yy, i, j) => (j < 2 ? OR[4] : OR[2])); f.kasten(x + 40, y - 9, 13, 9, T); f.kasten(x + 41, y - 8, 11, 7, PET[3]);
  f.kasten(x + 1, y - 38, 13, 5, T); f.kasten(x + 2, y - 37, 11, 3, F.grau4); f.kasten(x + 5, y - 33, 5, 3, T); f.linie(x + 15, y - 36, x + 15, y - 30, T, 2);
}
function rad(f, x, y, platt, t = 0) {                                     // Fahrrad, Räder stehen auf y
  const r = 14, v = [[x, 0], [x + 46, platt]];
  for (const [cx, q] of v) { const cy = y - r + (q ? 4 : 0); f.scheibe(cx, cy, r, T); f.scheibe(cx, cy, r - 3, LEER); for (let yy = cy - r; yy <= cy + r; yy++) for (let xx = cx - r; xx <= cx + r; xx++) if ((xx - cx) ** 2 + (yy - cy) ** 2 < (r - 2.6) ** 2 && f.hinten) f.px(xx, yy, f.hinten.d[Math.round(yy) * f.b + Math.round(xx)]); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 6 + t; f.linie(cx - Math.cos(a) * (r - 3), cy - Math.sin(a) * (r - 3), cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3), F.grau3); } f.scheibe(cx, cy, 2, T); if (q) { f.oval(cx, y - 2, 17, 3, T); f.oval(cx, y - 3, 14, 1, F.grau2); } }
  const h = y - r, w = h + (platt ? 4 : 0), S = [x + 17, h - 17], P = [x + 20, h], K = [x + 40, h - 18];
  for (const [d, c] of [[5, T], [3, OR[2]]]) { f.linie(x, h, S[0], S[1], c, d); f.linie(x, h, P[0], P[1], c, d); f.linie(S[0], S[1], P[0], P[1], c, d); f.linie(P[0], P[1], K[0], K[1], c, d); f.linie(S[0], S[1], K[0], K[1], c, d); f.linie(K[0], K[1], x + 46, w, c, d); }
  f.linie(S[0], S[1], S[0] - 2, S[1] - 7, T, 3); f.oval(S[0] - 3, S[1] - 9, 7, 3, T); f.kasten(S[0] - 8, S[1] - 11, 11, 2, HOLZ[3]); f.linie(K[0], K[1], K[0] - 2, K[1] - 9, T, 3); f.linie(K[0] - 2, K[1] - 9, K[0] + 6, K[1] - 10, T, 3); f.scheibe(P[0], P[1], 4, T); f.scheibe(P[0], P[1], 2, F.grau4); f.linie(P[0], P[1], P[0] + 4, P[1] + 7, T, 2); f.kasten(P[0] + 1, P[1] + 7, 7, 2, T);
}

// ---------- Straße ----------
/** Auto von der Seite, fährt nach rechts, 114 breit; y = Straße. o: farbe, eis (0–1), haube (offen), abdeckung, kopf (Flaeche), wippt */
export function auto(f, x, y, o = {}) {
  const C = o.farbe || OR, dy = o.wippt ? Math.round(o.wippt) : 0, yy = y - dy;
  const K = [[x + 2, yy - 13], [x + 4, yy - 24], [x + 24, yy - 27], [x + 38, yy - 45], [x + 74, yy - 45], [x + 92, yy - 27], [x + 108, yy - 23], [x + 113, yy - 14], [x + 111, yy - 7], [x + 3, yy - 7]];
  const dick = (P, d) => { const mx = P.reduce((s, p) => s + p[0], 0) / P.length, my = P.reduce((s, p) => s + p[1], 0) / P.length; return P.map(([a, b]) => [a + Math.sign(a - mx) * d, b + Math.sign(b - my) * d]); };
  f.form(dick(K, 1), T);
  f.form(K, (a, b) => { const v = (b - yy + 45) / 38; return b < yy - 42 ? C[4] : b === yy - 24 || b === yy - 25 && a > x + 90 ? C[4] : punkt(a, b) < v * 1.5 - .8 ? C[1] : C[2]; });
  f.kasten(x + 3, yy - 12, 109, 2, C[0]);
  const glas = o.nacht ? [F.himmel1, F.himmel2, F.himmel3] : [BL[2], BL[3], BL[4]];
  const S = [[[x + 41, yy - 42], [x + 55, yy - 42], [x + 55, yy - 28], [x + 30, yy - 28]], [[x + 59, yy - 42], [x + 72, yy - 42], [x + 86, yy - 28], [x + 59, yy - 28]]];
  for (const P of S) { f.form(dick(P, 1), T); f.form(P, (a, b) => ((a + b) % 23 < 4 ? glas[2] : punkt(a, b) < (b - yy + 42) / 20 ? glas[0] : glas[1])); }
  if (o.kopf) f.setze(o.kopf, x + 54, yy - 48, { nur: (a, b) => b < yy - 28 && b > yy - 43 && a > x + 59 && a < x + 73 + (b - yy + 42) });
  f.kasten(x + 57, yy - 42, 2, 34, C[1]); f.kasten(x + 63, yy - 22, 6, 2, T); f.kasten(x + 36, yy - 22, 6, 2, T);
  f.kasten(x + 107, yy - 21, 5, 5, T); f.kasten(x + 108, yy - 20, 4, 3, o.licht ? F.sCreme : GOLD[4]); f.kasten(x + 2, yy - 21, 4, 5, T); f.kasten(x + 3, yy - 20, 3, 3, F.rot2);
  if (o.haube) { f.form([[x + 86, yy - 27], [x + 108, yy - 23], [x + 104, yy - 19], [x + 88, yy - 20]], F.schatten); f.form([[x + 86, yy - 28], [x + 90, yy - 29], [x + 104, yy - 55], [x + 100, yy - 57]], T); f.form([[x + 88, yy - 29], [x + 90, yy - 30], [x + 102, yy - 54], [x + 101, yy - 55]], C[3]); f.linie(x + 100, yy - 24, x + 98, yy - 45, T); }
  if (o.eis) for (const P of S) f.form(P, (a, b) => (punkt(a, b) < o.eis * (.75 + .35 * zufall(Math.floor(a / 3), Math.floor(b / 3))) ? (zufall(a, b) > .7 ? BL[4] : F.weiss) : null));
  if (o.abdeckung) { const P = [[x + 55, yy - 45], [x + 74, yy - 46], [x + 95, yy - 26], [x + 88, yy - 22], [x + 57, yy - 24]]; f.form(dick(P, 1), T); f.form(P, (a, b) => ((a + b * 2) % 11 < 2 ? F.weiss : punkt(a, b) < (b - yy + 46) / 30 ? F.grau3 : F.grau4)); }
  for (const cx of [x + 22, x + 90]) { f.scheibe(cx, y - 8, 11, C[0]); f.scheibe(cx, y - 8, 10, T); f.scheibe(cx, y - 8, 6, F.grau3); f.scheibe(cx, y - 8, 4, F.grau4); f.scheibe(cx, y - 8, 1.6, T); f.px(cx - 2, y - 11, F.weiss); }
  return { fenster: [x + 66, yy - 35], haube: [x + 100, yy - 30] };
}
function strasse(winter) {
  return () => {
    const f = new Flaeche(B, H);
    f.kasten(0, 0, B, 200, winter ? verlauf([F.himmel1, F.himmel2, F.himmel3, F.himmel4, F.mond1], (x, y) => (y - 20) / 160) : verlauf([F.himmel3, F.himmel4, F.blau3, F.rosa, OR[4]], (x, y) => (y - 20) / 160));
    for (let i = 0; i < 26; i++) { const x = Math.floor(zufall(i, 1) * B), y = Math.floor(zufall(i, 2) * 70); f.px(x, y, F.himmel4); }
    // Häuserzeile
    for (const [x, b, h, k] of [[-6, 40, 62, 0], [32, 34, 46, 1], [66, 44, 72, 2], [110, 34, 50, 1], [142, 46, 66, 0]]) {
      const o = 186 - h, W = [[F.stein2, F.stein3], [PET[1], PET[2]], [F.stein1, F.stein2]][k];
      f.form([[x - 3, o], [x + b / 2, o - 18], [x + b + 3, o]], T); f.form([[x, o - 1], [x + b / 2, o - 16], [x + b, o - 1]], (a, y) => (winter && y < o - 5 + zufall(Math.floor(a / 4), k) * 4 ? F.weiss : (y + a) % 5 === 0 ? OR[0] : OR[1]));
      f.kasten(x, o, b, h, T); f.kasten(x + 1, o, b - 2, h, (a, y, i, j) => (j % 6 === 5 || (i + (Math.floor(j / 6) % 2) * 5) % 10 === 9 ? W[0] : W[1]));
      for (let q = 0; q * 14 < b - 16; q++) for (let r = 0; r * 18 < h - 16; r++) { const an = zufall(x + q, r, 6) > .55; f.kasten(x + 6 + q * 14, o + 6 + r * 18, 9, 11, T); f.kasten(x + 7 + q * 14, o + 7 + r * 18, 7, 9, an ? GOLD[3] : F.himmel2); f.kasten(x + 10 + q * 14, o + 7 + r * 18, 1, 9, T); if (winter) f.kasten(x + 5 + q * 14, o + 17 + r * 18, 11, 2, F.weiss); }
    }
    if (winter) for (const x of [14, 164]) { f.kasten(x - 1, 172, 3, 16, HOLZ[1]); for (const [a, h] of [[14, 160], [11, 150], [8, 142]]) { f.form([[x - a, h + 14], [x, h], [x + a, h + 14]], GR[1]); f.form([[x - a * .7, h + 9], [x, h], [x + a * .6, h + 8]], F.weiss); } }
    else for (const x of [10, 170]) { f.kasten(x - 1, 168, 4, 20, HOLZ[1]); f.oval(x, 158, 15, 14, T); f.oval(x, 158, 14, 13, kugel([GR[1], GR[2], GR[2], GR[3], GR[4]])); }
    f.kasten(0, 186, B, 12, (x, y, i, j) => (j === 0 ? T : winter ? (punkt(x, y) < j / 16 ? F.mond1 : F.weiss) : x % 18 === 0 || j === 6 ? F.putz1 : F.putz2)); f.kasten(0, 198, B, 3, (x, y, i, j) => (j === 0 ? F.putz3 : F.putz1));
    f.kasten(0, 201, B, H - 201, (x, y, i, j) => (winter && zufall(Math.floor(x / 5), Math.floor(y / 2)) > .72 ? F.mond1 : zufall(Math.floor(x / 3), y) > .93 ? F.grau3 : F.grau2));
    return f;
  };
}

// ---------- Zeltplatz ----------
function camping() {
  const f = new Flaeche(B, H);
  f.kasten(0, 0, B, 180, verlauf([F.himmel2, F.himmel3, F.himmel4, F.blau3, F.rosa, OR[4], F.gold4], (x, y) => (y - 10) / 150));
  for (let i = 0; i < 18; i++) f.px(Math.floor(zufall(i, 1) * B), Math.floor(zufall(i, 2) * 60), F.mond1);
  for (const [P, c, d] of [[[[-20, 172], [28, 112], [52, 134], [84, 104], [128, 150], [150, 132], [200, 172]], F.himmel4, F.mond1], [[[-10, 174], [20, 148], [58, 164], [104, 140], [150, 168], [190, 150], [200, 174]], F.himmel3, F.himmel4]]) { f.form([...P, [200, 180], [-20, 180]], (x, y) => c); for (let i = 1; i + 1 < P.length; i++) if (P[i][1] < P[i - 1][1] && P[i][1] < P[i + 1][1]) f.form([[P[i][0], P[i][1]], [P[i][0] + 9, P[i][1] + 10], [P[i][0] + 3, P[i][1] + 8], [P[i][0] - 2, P[i][1] + 13], [P[i][0] - 8, P[i][1] + 9]], d); }
  f.kasten(0, 170, B, 14, (x, y, i, j) => ((x * 3 + y * 7) % 23 < 6 && j % 3 === 1 ? F.gold4 : j < 3 ? F.rosa : BL[3]));
  for (const [x, h] of [[6, 58], [24, 44], [160, 62], [174, 48], [146, 40]]) { f.kasten(x - 1, 182, 3, 8, HOLZ[1]); for (let q = 0; q < 5; q++) { const y = 186 - h + q * h / 5.4, a = 5 + q * 3; f.form([[x - a, y + h / 4], [x, y], [x + a, y + h / 4]], T); f.form([[x - a + 2, y + h / 4 - 1], [x, y + 1], [x + a - 2, y + h / 4 - 1]], (xx, yy) => (xx < x ? GR[2] : GR[1])); } }
  f.kasten(0, 184, B, H - 184, (x, y, i, j) => (j === 0 ? GR[4] : zufall(Math.floor(x / 2), y, 2) > .9 ? GR[4] : punkt(x, y) < j / 40 ? GR[2] : GR[3]));
  // Zelt
  f.form([[10, 206], [44, 158], [80, 206]], T); f.form([[13, 205], [44, 161], [56, 205]], (x, y) => ((x - y * .6) % 16 < 2 ? OR[1] : OR[2])); f.form([[44, 161], [77, 205], [56, 205]], OR[3]); f.form([[34, 205], [44, 176], [52, 205]], T); f.form([[36, 205], [44, 180], [46, 205]], F.himmel1); f.linie(44, 160, 44, 152, HOLZ[2], 2); f.form([[45, 152], [55, 155], [45, 158]], GOLD[3]);
  // Klapptisch
  f.kasten(112, 184, 42, 4, T); f.kasten(113, 185, 40, 2, HOLZ[5]); f.linie(118, 188, 146, 205, T, 2); f.linie(146, 188, 118, 205, T, 2);
  return f;
}

// ---------- Garten mit Terrasse ----------
function garten(gut, nacht) {
  const f = new Flaeche(B, H);
  f.kasten(0, 0, B, 190, nacht ? verlauf([F.himmel0, F.himmel1, F.himmel2, F.himmel3, F.himmel4], (x, y) => (y - 10) / 160) : verlauf([BL[2], BL[3], BL[4], F.mond2, F.gold4], (x, y) => (y - 30) / 130));
  if (nacht) { for (let i = 0; i < 46; i++) f.px(Math.floor(zufall(i, 1) * B), Math.floor(zufall(i, 2) * 140), i % 4 ? F.mond1 : F.weiss); f.scheibe(150, 122, 11, F.mond1); f.scheibe(150, 122, 10, F.mond2); f.scheibe(154, 119, 8, F.himmel2); }
  else for (const [x, y, k] of [[24, 112, 1], [140, 122, .8], [96, 104, .6]]) for (const [a, b, r] of [[-12, 2, 7], [0, -3, 10], [12, 1, 8]]) f.oval(x + a * k, y + b * k, r * k, r * .7 * k, F.weiss);
  // Nachbarhaus, Hecke und Zaun
  f.form([[108, 150], [134, 128], [160, 150]], T); f.form([[111, 149], [134, 130], [157, 149]], (x, y) => ((x + y * 2) % 7 === 0 ? OR[0] : OR[1])); f.kasten(114, 149, 40, 30, T); f.kasten(115, 150, 38, 29, (x, y) => (punkt(x, y) < .3 ? F.putz3 : F.papier2)); f.kasten(128, 152, 11, 11, T); f.kasten(129, 153, 9, 9, nacht ? GOLD[3] : BL[3]); f.kasten(133, 153, 1, 9, T);
  const oben = (x) => 158 + Math.round(Math.sin(x * .21) * 3 + Math.sin(x * .07 + 1) * 3); for (let x = 0; x < B; x++) for (let y = oben(x) - 1; y < 190; y++) f.px(x, y, y < oben(x) ? T : zufall(x >> 1, y >> 1, 3) > .8 ? GR[3] : punkt(x, y) < (y - oben(x)) / 26 ? GR[1] : GR[2]);
  for (let x = -3; x < 104; x += 11) { f.form([[x, 200], [x, 171], [x + 4, 166], [x + 8, 171], [x + 8, 200]], T); f.form([[x + 1, 199], [x + 1, 172], [x + 4, 168], [x + 7, 172], [x + 7, 199]], (a, y, i) => (a > x + 5 ? HOLZ[3] : HOLZ[4])); } for (const y of [176, 189]) { f.kasten(0, y, 106, 4, T); f.kasten(0, y + 1, 105, 2, HOLZ[5]); }
  // Apfelbaum links, Rasen, Terrasse
  f.form([[7, 206], [10, 150], [18, 150], [22, 206]], T); f.form([[9, 205], [12, 150], [16, 150], [19, 205]], (x) => (x > 15 ? HOLZ[1] : HOLZ[2])); for (const [x, y, r] of [[2, 138, 17], [28, 134, 17], [14, 122, 18], [38, 146, 10]]) f.oval(x, y, r + 1, r * .85 + 1, T); for (const [x, y, r] of [[2, 138, 17], [28, 134, 17], [14, 122, 18], [38, 146, 10]]) f.oval(x, y, r, r * .85, kugel([GR[1], GR[2], GR[2], GR[3], GR[4]], { ly: -.8, raster: 1 })); for (const [x, y] of [[6, 144], [24, 140], [34, 128], [16, 120], [38, 150]]) { f.scheibe(x, y, 3, T); f.scheibe(x, y, 2, F.rot2); f.px(x - 1, y - 1, F.weiss); }
  f.kasten(0, 198, B, H - 198, (x, y, i, j) => (j === 0 ? GR[4] : zufall(Math.floor(x / 2), y, 2) > .9 ? GR[4] : punkt(x, y) < j / 40 ? GR[2] : GR[3]));
  for (const [x, c] of [[84, F.weiss], [98, GOLD[3]], [70, F.rosa], [50, F.weiss]]) { f.linie(x, 202, x, 206, GR[1]); f.kasten(x - 1, 199, 3, 3, c); f.px(x, 200, GOLD[2]); }
  f.form([[104, 204], [B, 204], [B, 214], [96, 214]], (x, y) => (y < 206 ? F.putz3 : (x + y) % 17 === 0 || y === 209 ? F.putz1 : F.putz2));
  // Gartentisch und Topf mit Lavendel
  f.oval(136, 184, 25, 4, T); f.oval(136, 183, 23, 2, F.weiss); f.kasten(135, 186, 4, 19, T); f.kasten(136, 186, 2, 18, F.linie); f.linie(137, 200, 127, 206, T, 3); f.linie(137, 200, 147, 206, T, 3);
  f.form([[164, 194], [178, 194], [176, 207], [166, 207]], T); f.form([[165, 195], [177, 195], [175, 206], [167, 206]], (x) => (x > 172 ? OR[1] : OR[2])); for (let i = 0; i < 7; i++) { const x = 164 + i * 2.3, h = 14 + zufall(i, 4) * 8; f.linie(171, 194, x, 194 - h, GR[1]); f.kasten(x - 1, 192 - h, 3, 5, BL[3]); f.px(x, 192 - h, F.rosa); }
  return f;
}

// ---------- Bahnsteig ----------
function bahnhof() {
  const f = new Flaeche(B, H);
  f.kasten(0, 0, B, 196, verlauf([F.himmel1, F.himmel2, F.himmel3, F.himmel4], (x, y) => y / 180));
  for (let i = 0; i < 30; i++) { const x = Math.floor(zufall(i, 1) * B), h = 20 + Math.floor(zufall(i, 2) * 44), b = 12 + Math.floor(zufall(i, 3) * 14); f.kasten(x, 186 - h, b, h, F.himmel2); for (let q = 0; q < 6; q++) if (zufall(i, q, 4) > .5) f.kasten(x + 2 + (q % 3) * 4, 190 - h + Math.floor(q / 3) * 7, 2, 3, GOLD[2]); }
  // Dach mit Trägern
  f.form([[-4, 110], [184, 96], [184, 112], [-4, 126]], T); f.form([[-4, 112], [184, 98], [184, 104], [-4, 118]], PET[3]); f.form([[-4, 119], [184, 105], [184, 110], [-4, 124]], PET[1]); for (let x = 6; x < B; x += 22) f.linie(x, 124 - x * .074, x + 6, 112 - x * .074, PET[1], 2);
  for (const x of [20, 160]) { f.kasten(x - 4, 112, 9, 86, T); f.kasten(x - 3, 112, 7, 86, (a, y, i) => (i < 2 ? PET[4] : i > 4 ? PET[1] : PET[2])); f.kasten(x - 7, 192, 15, 6, T); f.kasten(x - 6, 193, 13, 4, PET[2]); }
  // Anzeige und Uhr
  f.kasten(62, 116, 2, 12, T); f.kasten(128, 111, 2, 17, T); f.kasten(50, 127, 92, 30, T); f.kasten(52, 129, 88, 26, F.himmel0); f.rahmen(51, 128, 90, 28, F.grau3);
  f.scheibe(37, 136, 11, T); f.scheibe(37, 136, 9, F.papier); for (let i = 0; i < 12; i++) f.px(37 + Math.sin(i * Math.PI / 6) * 7, 136 - Math.cos(i * Math.PI / 6) * 7, T); f.linie(37, 136, 37, 130, T, 2); f.linie(37, 136, 41, 138, F.rot2);
  // Bank und Steckdose, die schon jemand hat
  f.kasten(0, 196, B, H - 196, (x, y, i, j) => (j === 0 ? T : j < 3 ? F.weiss : j < 14 ? (x % 20 === 0 || j === 8 ? F.putz1 : F.putz2) : j === 14 ? T : j < 40 ? (zufall(Math.floor(x / 3), Math.floor(y / 2)) > .5 ? F.stein1 : F.stein2) : F.stein0)); for (const y of [226, 240]) f.kasten(0, y, B, 3, (x, yy, i, j) => (j ? F.grau3 : F.grau4));
  f.kasten(34, 188, 50, 4, T); f.kasten(35, 189, 48, 2, OR[3]); f.kasten(34, 176, 50, 8, T); f.kasten(35, 177, 48, 6, (x, y, i, j) => (j === 2 ? T : OR[2])); for (const x of [39, 76]) { f.kasten(x, 184, 3, 20, T); f.kasten(x + 1, 184, 1, 19, F.grau3); }
  f.kasten(104, 176, 16, 28, T); f.kasten(105, 177, 14, 26, (x, y, i, j) => (j < 4 ? PET[4] : i > 10 ? PET[1] : PET[2])); f.kasten(108, 182, 8, 3, T);
  return f;
}

// ---------- Konzert ----------
function konzert() {
  const f = new Flaeche(B, H);
  f.kasten(0, 0, B, H, verlauf([F.sNacht, F.sNacht, F.sNacht2, F.sNacht2], (x, y) => y / 200));
  f.kasten(0, 110, B, 7, T); for (let x = 0; x < B; x += 8) { f.linie(x, 111, x + 4, 115, F.sGrau); f.linie(x + 4, 115, x + 8, 111, F.sGrau); }
  for (const x of [8, 168]) f.kasten(x - 3, 110, 7, 80, (a, y, i) => (i === 0 || i === 6 ? F.sGrau : (y + i) % 8 < 2 ? F.sGrau : T));
  f.kasten(14, 176, 152, 12, F.sPetrol2); f.kasten(14, 176, 152, 2, F.sPetrol3);
  return f;
}
const MENGE = [[-4, 0, 1], [16, 5, 0], [34, 1, 1], [52, 6, 0], [104, 4, 0], [122, 0, 1], [140, 5, 0], [158, 1, 1], [176, 4, 0]];

// ---------- Beschreibung aller Orte ----------
const lampenlicht = (L, x, y, r, v) => L.kreis(x, y, r, v, .8, [DECKE - 3, 214]);
export const ORTE = {
  bad: {
    bild: bad, figur: [72, BODEN], platz: [136, 173],
    licht: (L, gut, t, { eigen }) => { const hell = gut || !eigen; L.alles(.7); L.feld(0, 0, B, DECKE - 3, 1.6); L.feld(0, DECKE - 3, B, 83, hell ? 3.1 : 2.5); if (!hell) for (let y = DECKE; y < 200; y++) for (let x = 90; x < B; x++) L.d[y * B + x] = 2.2; },
    leben: (w, ui, t, gut) => { if (!gut && takt(t, 1.4) % 2) w.px(160, 146 + (takt(t, 14) % 26), BL[4]); }
  },
  kueche: {
    bild: kueche, figur: [62, BODEN], platz: [104, 173],
    licht: (L) => { L.alles(.7); L.feld(0, 0, B, DECKE - 3, 1.6); L.feld(0, DECKE - 3, B, 83, 2.7); lampenlicht(L, 66, 156, 60, 3.6); lampenlicht(L, 130, 196, 26, 3.4); },
    leben: (w, ui, t) => { for (let i = 0; i < 7; i++) { const q = (t * .5 + i / 7) % 1; w.scheibe(131 + Math.sin(q * 7 + i * 2) * (3 + q * 6), 155 - q * 26, 2.6 + q * 3 - (q > .8 ? 3 : 0), q > .55 ? F.linie : F.weiss); } }
  },
  buero: {
    bild: buero, figur: [44, BODEN], platz: [146, BODEN],
    licht: (L, gut, t, { eigen }) => { L.alles(.7); L.feld(0, 0, B, DECKE - 3, 1.6); L.feld(0, DECKE - 3, B, 83, gut || !eigen ? 3 : 2.4); lampenlicht(L, 13, 154, 74, 3.6); },
    leben: (w, ui, t, geloest, { eigen }) => {
      const gut = geloest || !eigen; stehlampe(w, 13, BODEN, true);
      w.kasten(76, 163, 27, 19, T); w.kasten(77, 164, 25, 17, F.grau2); w.kasten(79, 166, 21, 13, gut ? F.sTv1 : F.sBlau); w.kasten(74, 181, 31, 3, T); w.kasten(75, 181, 29, 1, F.grau4);
      if (gut) { w.scheibe(89, 171, 3, F.haut3); w.kasten(85, 175, 9, 4, F.sOrange); w.kasten(86, 168, 7, 2, F.haar1); w.px(88, 171, T); w.px(91, 171, T); w.kasten(88, 173, 4, 1 + (takt(t, 7) % 2), F.haut0); } else { const a = takt(t, 8) % 8; for (let i = 0; i < 8; i++) { const q = i / 8 * Math.PI * 2; w.px(89 + Math.round(Math.cos(q) * 4), 172 + Math.round(Math.sin(q) * 4), i === a ? F.sWeiss : (a - i + 8) % 8 < 3 ? F.sMond : F.sGrau2); } }
      if (eigen) funk(ui, 89, 158, gut ? 1 + takt(t, 5) % 4 : takt(t, 2) % 2 ? 1 : 0, gut ? F.sGruen : F.sRot);
    }
  },
  sofa: {
    bild: sofaraum, figur: [98, BODEN], platz: [51, 196],
    licht: (L) => { L.alles(.7); L.feld(0, 0, B, DECKE - 3, 1.6); L.feld(0, DECKE - 3, B, 83, 2.7); lampenlicht(L, 13, 154, 74, 3.8); lampenlicht(L, 141, 178, 44, 3.4); },
    leben: (w, ui, t) => { stehlampe(w, 13, BODEN, true); sofa(w, 24, BODEN); fernseher(w, 125, BODEN, true, t); }
  },
  sofaDunkel: {                                                     // Stromausfall: Lampe und Fernseher gehen erst am Ende wieder an
    bild: sofaraum, figur: [98, BODEN], platz: [51, 196],
    licht: (L, gut) => { L.alles(gut ? .7 : .5); L.feld(0, 0, B, DECKE - 3, 1.6); L.feld(0, DECKE - 3, B, 83, gut ? 2.7 : 1.6); if (gut) { lampenlicht(L, 13, 154, 74, 3.8); lampenlicht(L, 141, 178, 44, 3.4); } },
    leben: (w, ui, t, gut) => { stehlampe(w, 13, BODEN, gut); sofa(w, 24, BODEN); fernseher(w, 125, BODEN, gut, t); }
  },
  sofaFleck: {
    bild: sofaraum, figur: [92, BODEN], platz: [51, 196],
    licht: (L) => { L.alles(.7); L.feld(0, 0, B, DECKE - 3, 1.6); L.feld(0, DECKE - 3, B, 83, 2.6); lampenlicht(L, 13, 154, 74, 3.8); lampenlicht(L, 134, 178, 44, 3.4); },
    leben: (w, ui, t, gut) => { stehlampe(w, 13, BODEN, true); sofa(w, 24, BODEN); fernseher(w, 118, BODEN, true, t); if (!gut) { w.oval(50, 196, 9, 3, F.rot1); w.oval(44, 192, 4, 4, F.rot1); w.oval(57, 191, 3, 4, F.rot1); w.px(48, 187, F.rot1); w.px(61, 197, F.rot1); w.px(40, 188, F.rot1); w.oval(51, 195, 5, 2, F.rot2); w.form([[60, 186], [66, 181], [69, 186], [64, 190]], F.weiss); w.linie(65, 187, 71, 193, F.linie); } }
  },
  sofaKatze: {
    bild: sofaraum, figur: [44, BODEN - 1], platz: [118, 185],
    licht: (L) => { L.alles(.7); L.feld(0, 0, B, DECKE - 3, 1.6); L.feld(0, DECKE - 3, B, 83, 2.8); lampenlicht(L, 13, 154, 74, 3.8); },
    leben: (w, ui, t, gut) => {
      stehlampe(w, 13, BODEN, true); sofa(w, 20, BODEN);
      brett(w, 100, 184, 60, 22); for (const x of [104, 131]) { w.rahmen(x, 188, 24, 14, HOLZ[2]); w.kasten(x + 11, 194, 3, 2, GOLD[3]); }
      const k = gut ? 0 : Math.round(Math.sin(t * 9) * (Math.sin(t * 1.6) > 0 ? 2 : .4)), vx = 142; w.form([[vx - 5 + k, 168], [vx + 5 + k, 168], [vx + 8 + k / 2, 176], [vx + 4, 184], [vx - 4, 184], [vx - 8 + k / 2, 176]], T); w.form([[vx - 3 + k, 169], [vx + 3 + k, 169], [vx + 6 + k / 2, 176], [vx + 3, 183], [vx - 3, 183], [vx - 6 + k / 2, 176]], (x, y) => (y === 176 || y === 177 ? F.papier : x < vx - 2 ? PET[4] : PET[3])); for (const [a, h, c] of [[-4, 14, OR[3]], [1, 18, GOLD[3]], [5, 13, F.rosa]]) { w.linie(vx + k, 168, vx + a + k * 2, 168 - h, GR[2]); w.scheibe(vx + a + k * 2, 167 - h, 2.6, T); w.scheibe(vx + a + k * 2, 167 - h, 1.7, c); }
      if (gut) { const q = (t * .8) % 1; w.setze(katzeKlein({ schwanz: t * 2 }), 84 + q * 40, 176 - Math.sin(q * Math.PI) * 30); w.oval(104 + q * 60, 158 - Math.sin(q * Math.PI) * 26, 5, 2, F.sOrange2); } else w.setze(katzeKlein({ zu: (t * .6) % 1 < .5, schwanz: t * 1.4 }), 107, 184 - 34);
    }
  },
  schlafen: {
    bild: schlafen, figur: null, platz: [153, 179],
    licht: (L, gut) => { L.alles(.6); L.feld(0, 0, B, DECKE - 3, 1.2); L.feld(0, DECKE - 3, B, 83, gut ? 2.2 : 1.35); if (gut) lampenlicht(L, 153, 168, 90, 3.6); else lampenlicht(L, 107, 158, 56, 2); },
    leben: (w, ui, t, gut, h) => {
      if (gut && h.eigen) for (let y = DECKE; y < 178; y++) for (let x = 0; x < B; x++) { const q = Math.sin(x * .09 + t * 1.6 + Math.sin(y * .16 + t) * 1.4) + Math.sin(x * .05 - y * .13 - t * 1.1), k = 1 - (y - DECKE) / 52; if (q > .9 && punkt(x, y) < k * 1.1) w.px(x, y, [F.sPetrol3, F.sTv1, F.sTv2, F.sOrange3, F.sGelb, F.sRot][Math.floor((x / 34 + t * .5 + y / 60) % 6)]); }
      w.setze(kopf({ augen: gut ? 'froh' : (t * .5) % 1 < .12 ? 'zu' : 'auf', mund: gut ? 'froh' : 'zu' }), 18, 163); bettdecke(w);
      if (gut && h.eigen) w.gross(h.produkt, 153, 179 - h.produkt.h * .17, .34);
    }
  },
  garage: {
    bild: garage, figur: [58, BODEN], platz: [140, 176],
    licht: (L) => { L.alles(.7); L.feld(0, 0, B, DECKE - 3, 1.6); L.feld(0, DECKE - 3, B, 83, 2.5); lampenlicht(L, 94, 150, 78, 3.6); },
    leben: (w) => werkbank(w, 104, BODEN)
  },
  garageRad: {
    bild: garage, figur: [58, BODEN], platz: [122, 167],
    licht: (L) => { L.alles(.7); L.feld(0, 0, B, DECKE - 3, 1.6); L.feld(0, DECKE - 3, B, 83, 2.5); lampenlicht(L, 94, 150, 78, 3.6); },
    leben: (w, ui, t, gut, h) => { w.hinten = h.grund; const platt = h.eigen && !gut; rad(w, 100, 204, platt ? 1 : 0); if (h.gegner === 'matsch' && !gut) for (let i = 0; i < 26; i++) { const a = zufall(i, 1), r = 1 + zufall(i, 3) * 2.6, x = i % 2 ? 100 + (i % 4 > 1 ? 46 : 0) + Math.cos(i) * 12 : 104 + a * 40, y = i % 2 ? 190 + Math.sin(i) * 12 : 174 + zufall(i, 2) * 18; w.scheibe(x, y, r + 1, HOLZ[0]); w.scheibe(x, y, r, HOLZ[1]); } if (platt) for (let i = 0; i < 3; i++) { const q = (t * 1.1 + i / 3) % 1; w.linie(164 + q * 9, 196 - i * 3 - q * 4, 167 + q * 9, 195 - i * 3 - q * 4, F.weiss); } }
  },
  garageAuto: {
    bild: garage, figur: [62, BODEN], platz: [104, 182],
    licht: (L, gut, t, { eigen }) => { L.alles(.55); L.feld(0, 0, B, DECKE - 3, 1.2); L.feld(0, DECKE - 3, B, 83, !eigen ? 2.6 : gut ? 2.3 : 1.2); if (gut && eigen) lampenlicht(L, 92, 168, 74, 4); if (!eigen) lampenlicht(L, 94, 150, 78, 3.6); },
    leben: (w, ui, t, gut, h) => { spiegelAuto(w, 78, 204, { farbe: [F.himmel1, BL[1], BL[2], BL[3], BL[4]], haube: h.eigen, nacht: h.eigen && !gut }); if (gut && h.eigen) w.gross(h.produkt, 92, 160, .3); }
  },
  strasse: {
    bild: strasse(false), figur: null, platz: [132, 187],
    licht: (L, gut) => { L.alles(gut ? 3.2 : 2.8); },
    leben: (w, ui, t, gut, { eigen }) => {
      auto(w, 34, 208, { farbe: PET.slice(1), wippt: gut ? Math.abs(Math.sin(t * 8)) * 1.6 : 0, kopf: kopf({ augen: gut ? 'froh' : (t * .5) % 1 < .1 ? 'zu' : 'auf', mund: gut ? 'froh' : 'zu' }) });
      if (eigen && gut) for (let i = 0; i < 4; i++) { const q = (t * .6 + i / 4) % 1; note(ui, 96 + i * 13 - q * 6, 156 - q * 26 - (i % 2) * 6, i % 2 ? F.sOrange2 : F.sGelb); } else if (eigen) kabel(w, 100, 160, t);
    }
  },
  winter: {
    bild: strasse(true), figur: [156, BODEN + 1], platz: [114, 187],
    licht: (L, gut) => { L.alles(gut ? 3.1 : 2.5); },
    leben: (w, ui, t, gut, { eigen }) => {
      auto(w, 16, 208, { farbe: OR, eis: gut || !eigen ? 0 : 1 });
      for (let i = 0; i < 34; i++) { const y = (zufall(i, 1) * 210 + t * (12 + zufall(i, 3) * 14)) % 210, x = (zufall(i, 2) * B + Math.sin(t * .8 + i) * 5 + B) % B; w.px(x, y, F.weiss); if (i % 3 === 0) w.px(x + 1, y, F.weiss); }
    }
  },
  garten: {
    bild: garten, figur: [62, BODEN], platz: [136, 184],
    licht: (L, gut) => { L.alles(gut ? 3.3 : 2.9); },
    leben: (w, ui, t, gut, { nacht }) => {
      if (nacht) for (let i = 0; i < 9; i++) { const x = 44 + i * 14.5, y = 146 + Math.sin(i / 8 * Math.PI) * 9; if (i) w.linie(x - 14.5, 146 + Math.sin((i - 1) / 8 * Math.PI) * 9, x, y, T); w.kasten(x - 1, y + 1, 3, 4, gut ? (takt(t, 3) + i) % 5 ? F.sGelb : F.sCreme : F.sGrau); }
      else { const q = t * .5, x = 74 + Math.sin(q * 2.1) * 26, y = 158 + Math.sin(q * 5) * 7, k = takt(t, 9) % 2; w.kasten(x, y, 1, 4, T); w.kasten(x - 2 - k, y, 2 + k, 3, OR[3]); w.kasten(x + 1, y, 2 + k, 3, OR[3]); }
    }
  },
  camping: {
    bild: camping, figur: [94, BODEN], platz: [138, 185],
    licht: (L, gut) => { L.alles(gut ? 3.4 : 2.6); },
    leben: (w, ui, t, gut, h) => {
      if (h.nacht) { for (let i = 0; i < 40; i++) w.px(Math.floor(zufall(i, 5) * B), Math.floor(zufall(i, 6) * 128), (takt(t, 2) + i) % 6 ? F.mond2 : F.weiss); w.scheibe(96, 122, 9, F.mond2); w.scheibe(100, 119, 7, F.himmel3); }
      else if (gut) { w.scheibe(88, 158, 13, F.sGelb); w.scheibe(88, 158, 11, F.sCreme); w.kasten(60, 170, 60, 14, (x, y, i, j) => ((x + takt(t, 6)) % 7 < 4 && j % 3 ? F.gold4 : null)); }
      if (!h.eigen) return;
      w.kasten(124, 175, 10, 10, T); w.kasten(125, 176, 8, 8, (x, y, i) => (i < 2 ? F.weiss : F.papier2)); w.kasten(133, 177, 4, 5, T); w.kasten(134, 178, 2, 3, LEER);
      if (gut) { for (let i = 0; i < 5; i++) { const q = (t * .6 + i / 5) % 1; w.scheibe(128 + Math.sin(q * 6 + i) * 3, 172 - q * 18, 1.6 + q * 1.4, F.weiss); } } else for (let i = 0; i < 3; i++) w.px(127 + i * 2, 173 - (takt(t, 3) + i) % 2, BL[4]);
    }
  },
  bahnhof: {
    bild: bahnhof, figur: [62, 205], platz: [139, 205],
    licht: (L, gut) => { L.alles(1.5); L.feld(0, 158, B, 56, gut ? 3 : 2.4); L.kreis(94, 142, 72, 3.2, .8); L.kreis(37, 136, 20, 3.4, .6); },
    leben: (w, ui, t, gut, { schild: [oben, ...unten] = ['ICE 10:04', '+ 40 Min', 'Verspätung'] }) => { schrift(w, oben, 57, 132, F.sGelb, { deko: true }); schrift(w, unten[takt(t, 1.4) % unten.length], 57, 145, F.sOrange3, { deko: true }); }
  },
  konzert: {
    bild: konzert, figur: [78, BODEN + 3], platz: [130, 176],
    licht: (L) => { L.alles(1.4); L.kreis(78, 180, 60, 2.8, .9); },
    leben: (w, ui, t) => {
      const FA = [F.sOrange2, F.sPetrol3, F.sGelb, F.sRot, F.sTv1];
      for (let i = 0; i < 5; i++) { const x = 22 + i * 34, a = Math.PI / 2 + Math.sin(t * 1.5 + i * 1.7) * .55, c = FA[(i + takt(t, 2.07)) % 5]; for (let r = 4; r < 92; r++) { const h = 1.5 + r * .13; for (let q = -h; q <= h; q++) { const X = Math.round(x + Math.cos(a) * r - Math.sin(a) * q), Y = Math.round(117 + Math.sin(a) * r + Math.cos(a) * q); if (Y < 176 && punkt(X, Y) < .42 - r / 280) w.px(X, Y, c); } } w.kasten(x - 4, 115, 9, 5, T); w.kasten(x - 2, 119, 5, 2, c); }
      for (const [x, h] of [[58, 24], [92, 28], [124, 24]]) { const hopp = Math.round(Math.abs(Math.sin(t * 6.5 + x)) * 2); w.scheibe(x, 176 - h - hopp + 3, 4, F.sNacht); w.kasten(x - 4, 176 - h + 7 - hopp, 9, h - 7 + hopp, F.sNacht); if (x !== 92) { w.linie(x - 9, 160 - hopp, x + 12, 154 - hopp, F.sNacht, 4); } else { w.linie(x, 158 - hopp, x + 8, 151 - hopp, F.sNacht, 2); w.kasten(x + 7, 148, 1, 28, F.sGrau); } }
    },
    vorn: (w, t) => { for (const [x, d, hand] of MENGE) { const hopp = Math.round(Math.abs(Math.sin(t * 6.5 + x * .7)) * 3), y = 196 + d - hopp; w.oval(x, y, 9, 10, F.sDunkel); w.oval(x, y + 22, 15, 14, F.sDunkel); if (hand) { w.linie(x + 9, y + 12, x + 13, y - 18, F.sDunkel, 6); w.scheibe(x + 13, y - 21, 4, F.sDunkel); } } }
  }
};

/** Empfangsbögen, n = wie viele leuchten. */
export function funk(f, x, y, n, c) { for (let i = 0; i < 4; i++) { const r = 2 + i * 5, an = i < n; for (let a = -52; a <= 52; a += 4) { const w = (a - 90) * Math.PI / 180, X = x + Math.cos(w) * r, Y = y + Math.sin(w) * r; f.kasten(X - 1, Y - 1, 3, 3, F.sTinte); } } for (let i = 0; i < 4; i++) { const r = 2 + i * 5, an = i < n; for (let a = -50; a <= 50; a += 3) { const w = (a - 90) * Math.PI / 180; f.kasten(x + Math.cos(w) * r, y + Math.sin(w) * r, 1, 2, an ? c : F.sGrau2); } } }
export function note(f, x, y, c) { x = Math.round(x); y = Math.round(y); f.kasten(x - 1, y - 1, 9, 12, F.sTinte); f.kasten(x + 3, y, 1, 9, c); f.kasten(x + 3, y, 4, 2, c); f.kasten(x, y + 7, 4, 3, c); }
/** Kabelknäuel in der Luft über dem Auto. */
export function kabel(f, x, y, t, k = 1) { const w = Math.sin(t * 3) * 2; for (const [d, c] of [[4, T], [2, F.papier]]) { f.bogen([[x - 18 * k, y + w], [x - 4 * k, y - 22 * k], [x + 10 * k, y + 18 * k], [x + 18 * k, y - 4 * k]], c, d); f.bogen([[x - 12 * k, y + 8 * k], [x + 2 * k, y + 18 * k], [x + 16 * k, y - 20 * k], [x - 4 * k, y - 8 * k]], c, d); f.bogen([[x + 14 * k, y + 8 * k], [x - 22 * k, y + 12 * k], [x - 12 * k, y - 18 * k], [x + 8 * k, y - 10 * k]], c, d); } f.kasten(x + 17 * k, y - 8 * k, 7, 6, T); f.kasten(x + 17 * k + 1, y - 8 * k + 1, 4, 4, F.papier); f.kasten(x + 17 * k + 5, y - 8 * k + 2, 3, 2, F.grau4); }

function spiegelAuto(w, x, y, o) { const f = new Flaeche(130, 74); auto(f, 6, 70, o); w.setze(f, x, y - 70, { spiegel: true }); }
