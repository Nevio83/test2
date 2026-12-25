// Spielfigur (rund 42 Punkte hoch), Katze und Bauklotz. Die Figur entsteht aus Gelenkpunkten, der Kopf ist von Hand gesetzt. Sie schaut nach rechts, links wird gespiegelt.
import { F, Flaeche, LEER, bildchen, neu, mix, eng, kugel, reihe } from './pixel.js';
const T = F.tinte, OR = reihe('orange', 1, 5), BL = reihe('blau', 0, 4), H4 = reihe('haut', 0, 4);
const PLAN = { K: T, 1: F.haar1, 2: F.haar2, 3: F.haar3, 4: F.haar4, a: F.haut1, b: F.haut2, c: F.haut3, d: F.haut4, w: F.weiss, e: T, r: F.wange, m: F.haut0, z: F.weiss };
const KOPF = bildchen([
  '.....KKKK.............',
  '....K3443K............',
  '....K2332KKKKKK.......',
  '.....K22K333333KK.....',
  '....KKK33444333322K...',
  '...K223344433333322K..',
  '..K2233443333333322K..',
  '..K22334333333333222K.',
  '.K122333333322223222K.',
  '.K12233332222cccc222K.',
  '.K1223322bccccccccc2K.',
  '.K122222bcccccccccccK.',
  '.K1222221bcccccccccccK',
  '.K12bb21bccccccccccccK',
  '.K1bccb1bcccccccccccdK',
  '.K1bacb1bccccccccccddK',
  '..K1bb11brrccccccccrK.',
  '..K11111bbccccccccccK.',
  '...K111K.abbccccccbK..',
  '....KKK..KabbbbbbKK...',
  '..........KKKKKKK.....',
], PLAN);
const AUGEN = {                                                         // [x, y, Zeichen …] relativ zum Kopf
  auf: ['ww...ww', 'we...we', 'we...we'], zu: ['.......', '.......', 'ee...ee'], froh: ['.......', 'ee...ee', 'e.e..e.e'], weit: ['www.www', 'wew.wew', 'www.www'], runter: ['ww...ww', 'ww...ww', 'we...we'],
};
export function kopf(o = {}) {                                          // o: augen, mund, lampe (0 aus, 1 an), neig (0–1)
  const f = new Flaeche(32, 24); f.setze(KOPF, 2, 1); const A = AUGEN[o.augen || 'auf'];
  A.forEach((z, j) => [...z].forEach((c, i) => { if (c !== '.') f.px(14 + i, 13 + j, PLAN[c]); }));
  const m = o.mund || 'zu'; if (m === 'zu') f.kasten(17, 18, 3, 1, F.haut0); else if (m === 'auf') { f.kasten(17, 17, 3, 3, F.haut0); f.px(18, 19, F.wange); } else if (m === 'froh') { f.kasten(16, 17, 5, 1, F.haut0); f.kasten(17, 18, 3, 1, F.weiss); f.kasten(17, 19, 3, 1, F.haut0); }
  if (o.lampe !== undefined) lampeAmKopf(f, 2, 1, o.lampe, o.neig || 0);
  return f;
}
function lampeAmKopf(f, x, y, an, neig) {                               // schwarzes Band mit gelben Streifen, goldener Ring
  for (let i = 0; i < 18; i++) { const yy = y + 6 + Math.round(Math.sin(i / 17 * Math.PI) * 1.2) - (i > 11 ? 1 : 0) + (i < 3 ? 1 : 0); f.px(x + 2 + i, yy - 1, T); f.px(x + 2 + i, yy, i % 3 === 1 ? F.gold2 : F.grau1); f.px(x + 2 + i, yy + 1, i % 3 === 1 ? F.gold2 : F.grau1); f.px(x + 2 + i, yy + 2, T); }
  const lx = x + 18, ly = y + 7; f.kasten(lx - 1, ly - 4, 6, 8, T); f.kasten(lx, ly - 3, 4, 6, F.grau1); f.px(lx, ly - 3, F.grau3); f.px(lx + 1, ly - 3, F.grau3);
  if (neig < .34) { f.kasten(lx + 4, ly - 5, 5, 9, T); f.kasten(lx + 4, ly - 4, 2, 7, F.gold2); f.px(lx + 4, ly - 4, F.gold4); f.px(lx + 5, ly - 4, F.gold3); f.kasten(lx + 6, ly - 4, 2, 7, an ? F.sCreme : F.grau4); }
  else if (neig < .67) { f.form([[lx + 3, ly - 2], [lx + 8, ly - 3], [lx + 10, ly + 2], [lx + 5, ly + 5]], T); f.form([[lx + 4, ly - 1], [lx + 7, ly - 2], [lx + 8, ly + 1], [lx + 5, ly + 3]], F.gold2); f.linie(lx + 9, ly + 1, lx + 6, ly + 4, an ? F.sCreme : F.grau4); }
  else { f.kasten(lx + 2, ly + 2, 8, 6, T); f.kasten(lx + 3, ly + 3, 6, 2, F.gold2); f.px(lx + 3, ly + 3, F.gold4); f.kasten(lx + 3, ly + 5, 6, 2, an ? F.sCreme : F.grau4); }
}
const glied = (f, P, d, c, hell_) => { for (let i = 0; i + 1 < P.length; i++) f.linie(P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], T, d + 2); for (let i = 0; i + 1 < P.length; i++) f.linie(P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], c, d); };
/* Figur: o.geh (0–1 Schrittphase oder null), o.arme ('ruhig', 'hoch', 'vorn', 'spiel'), o.sitz, o.lampe, o.neig, o.augen, o.mund, o.links, o.hopp (Punkte hoch) */
export const FIG_B = 56, FIG_H = 60;                                    // Fußpunkt liegt bei (26, 57)
export function figur(o = {}) {
  const f = new Flaeche(FIG_B, FIG_H), x = 26, u = 57, g = o.geh, s = g == null ? 0 : Math.sin(g * Math.PI * 2), c = g == null ? 0 : Math.cos(g * Math.PI * 2), wipp = g == null ? 0 : Math.round(Math.abs(c) * 1.4) - 1, sitz = o.sitz;
  const hy = u - (sitz ? 9 : 12) + (sitz ? 0 : wipp), sy = hy - 11, bein = (vz, hinten) => {
    const farbe = hinten ? BL[1] : BL[2], fx = sitz ? x + 13 + (hinten ? 3 : 0) : x + vz * s * 6, fy = sitz ? u - 2 : u - 2 - (g == null ? 0 : Math.max(0, vz * c) * 4), kx = sitz ? x + 11 + (hinten ? 3 : 0) : (x + fx) / 2 + (g == null ? .4 : 1.6), ky = sitz ? hy + 1 : (hy + fy) / 2;
    glied(f, [[x + (hinten ? 2 : -1), hy], [kx, ky], [fx, fy - 2]], 5, farbe);
    const nackt = hinten; f.kasten(fx - 3, fy - 2, 9, 5, T); f.kasten(fx - 2, fy - 1, 7, 3, nackt ? F.haut2 : F.papier); if (!nackt) { f.kasten(fx - 2, fy - 2, 5, 1, OR[2]); f.px(fx + 4, fy, F.linie); } else f.px(fx + 4, fy + 1, F.haut1);
  };
  const arm = (hinten) => {
    const a = o.arme || 'ruhig', sx = x + (hinten ? 5 : -3), ay = sy + 3, farbe = hinten ? OR[1] : OR[2]; let e, h;
    if (a === 'hoch') { e = [sx + (hinten ? 6 : -6), ay - 3]; h = [sx + (hinten ? 8 : -8), ay - 13]; } else if (a === 'vorn') { e = [sx + 4, ay + 5]; h = [sx + 12, ay + 2]; } else if (a === 'spiel') { e = [sx + 2, ay + 6]; h = [sx + (hinten ? 8 : 12), ay + 6]; }
    else { const w = (hinten ? 1 : -1) * s; e = [sx + w * 3 - 1, ay + 5]; h = [sx + w * 7 + 1, ay + 10 - Math.abs(w) * 2]; }
    glied(f, [[sx, ay], e, h], 4, farbe); f.scheibe(h[0], h[1], 2.2, T); f.scheibe(h[0], h[1], 1.3, F.haut3);
  };
  arm(true); bein(-1, true); bein(1, false);
  f.kasten(x - 7, sy, 15, 13, T); f.px(x - 7, sy, LEER); f.kasten(x - 6, sy + 1, 13, 11, (xx, yy, i, j) => j > 9 ? OR[1] : i < 2 ? OR[1] : i > 9 ? OR[3] : OR[2]); f.kasten(x + 1, sy + 7, 6, 3, OR[1]); f.linie(x + 3, sy + 1, x + 3, sy + 4, F.papier); f.linie(x + 6, sy + 1, x + 6, sy + 3, F.papier);
  if (o.arme === 'spiel') { f.kasten(x + 9, sy + 6, 9, 6, T); f.kasten(x + 10, sy + 7, 7, 4, F.papier2); f.px(x + 12, sy + 8, T); f.px(x + 15, sy + 9, F.orange3); }
  const kx = x - 11 + (o.neig ? 1 : 0), ky = sy - 21 + (o.neig ? 1 : 0); f.setze(kopf(o), kx, ky); arm(false);
  f.lampe = o.neig > .67 ? [kx + 26, ky + 14] : o.neig > .34 ? [kx + 27, ky + 11] : [kx + 27, ky + 7]; f.auge = [kx + 14, ky + 13]; return f;
}
export function setzeFigur(ziel, o, x, y) {                              // (x, y) = Fußpunkt; gibt die Stelle der Lampe zurück
  const f = figur(o), l = o.links, dx = l ? x - (FIG_B - 1 - 26) : x - 26, dy = y - 57 - (o.hopp || 0); ziel.setze(f, dx, dy, { spiegel: l });
  const q = ([a, b]) => [l ? dx + FIG_B - 1 - a : dx + a, dy + b]; return { lampe: q(f.lampe), auge: q(f.auge), dx, dy };
}

/* ---------- Katze (sitzt, schaut nach vorn), klein ---------- */
export function katzeKlein(o = {}) {                                     // o: socke, zu (Augen), schwanz (0–1)
  const f = new Flaeche(36, 36), K = [F.katze1, F.katze2, F.katze3, F.katze4], x = 15, w = Math.round(Math.sin((o.schwanz || 0) * Math.PI * 2) * 3); f.oy = 4;
  f.bogen([[x + 7, 28], [x + 15, 29], [x + 15 + w, 18]], T, 5); f.bogen([[x + 7, 28], [x + 15, 29], [x + 15 + w, 18]], K[1], 3); f.oval(x, 23, 8, 8, T); f.oval(x, 23, 7, 7, kugel(K)); f.oval(x, 25, 3, 5, F.katze5); f.kasten(x - 6, 28, 5, 3, T); f.kasten(x + 2, 28, 5, 3, T); f.kasten(x - 5, 28, 3, 2, F.papier); f.kasten(x + 3, 28, 3, 2, F.papier);
  for (const r of [-1, 1]) { f.form([[x + r * 8, 10], [x + r * 7, 1], [x + r * 1, 6]], T); f.form([[x + r * 7, 9], [x + r * 6, 4], [x + r * 3, 7]], r < 0 ? K[1] : K[2]); f.px(x + r * 6, 7, F.rosa); }
  f.oval(x, 12, 9, 7.4, T); f.oval(x, 12, 8, 6.4, kugel(K)); f.oval(x, 15, 4, 3, F.katze5); f.px(x, 13, F.rosa); f.px(x - 1, 13, F.rosa); f.px(x - 2, 15, T); f.px(x + 1, 15, T);
  if (o.zu) { f.kasten(x - 6, 11, 4, 1, T); f.kasten(x + 2, 11, 4, 1, T); } else { for (const a of [x - 6, x + 2]) { f.kasten(a, 9, 4, 4, F.sAuge); f.kasten(a + 1, 9, 2, 4, F.sAuge2); f.kasten(a + 1, 10, 1, 3, F.sTinte); } }
  f.oy = 0; if (o.socke) socke(f, x - 5, 0); f.augen = [[x - 6, 13], [x + 2, 13]]; return f;
}
const SOCKE = bildchen([
  '......KKKKKKKK......',
  '....KKwwwwwwwwKK....',
  '...KwwwwwwwwwwwwK...',
  '..KwwwwwwKKwwwwwwK..',
  '..KwwwwKK..KwwwwwK..',
  '.KoooooK...KwwwwwK..',
  '.KwwwwwwK..KoooowK..',
  'KoooooooK...KooooK..',
  'KwwwwwwwwK...KKKK...',
  '.KKKKKKKKK..........',
], { K: T, w: F.papier, o: OR[2] });
function socke(f, x, y) { f.setze(SOCKE, x, y); }
export const klotz = () => neu(14, 12, (f) => { f.kasten(1, 4, 12, 7, (x, y, i, j) => j === 0 ? F.rot2 : i > 9 ? F.rot1 : F.rot2); f.kasten(2, 2, 4, 2, OR[4]); f.kasten(8, 2, 4, 2, OR[4]); f.kasten(1, 4, 12, 1, OR[4]); }, T);
