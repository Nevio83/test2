// Bewegliche Figur von der Seite: Gelenke aus Winkeln, dazu drei Arten, sie zu malen (Strichmännchen, Scherenschnitt, bunt).
// Winkel zählen von „hängt nach unten“ nach vorn (Blickrichtung +x). Größe 1 = ganze Figur vom Scheitel bis zur Sohle.

import { TAU } from './film.js';

const { sin, cos, PI, max } = Math;
const LANG = { bein: .245, wade: .25, rumpf: .3, hals: .035, arm: .155, unter: .145, kopf: .066, fuss: .07 };

/** Haltung → Gelenke. h = { lehnen, kopf, arme: [[Schulter, Ellbogen]×2], beine: [[Hüfte, Knie]×2], hoch } */
export function gelenke(h, lang = LANG) {
  const l = { ...LANG, ...lang }, geh = ([x, y], w, s) => [x + sin(w) * s, y + cos(w) * s], huefte = [0, 0];
  const lehnen = h.lehnen || 0, schulter = geh(huefte, PI - lehnen, l.rumpf), hals = geh(schulter, PI - lehnen, l.hals), kopf = geh(hals, PI - lehnen - (h.kopf || 0), l.kopf);
  const arme = h.arme.map(([a, e]) => { const ell = geh(schulter, a + lehnen * .4, l.arm); return [schulter, ell, geh(ell, a + lehnen * .4 + e, l.unter)]; });
  const beine = h.beine.map(([a, k, f = 0]) => { const knie = geh(huefte, a, l.bein), ferse = geh(knie, a - k, l.wade); return [huefte, knie, ferse, geh(ferse, a - k + PI / 2 - .15 - f, l.fuss)]; });
  // Tiefster Fuß steht auf dem Boden (y = 0), sonst schwebt die Figur
  const unten = max(...beine.flatMap(([, k, f, z]) => [k[1], f[1], z[1]])) + (h.hoch || 0), m = ([x, y]) => [x, y - unten];
  return { huefte: m(huefte), schulter: m(schulter), hals: m(hals), kopf: m(kopf), r: l.kopf, w: -lehnen - (h.kopf || 0), arme: arme.map((a) => a.map(m)), beine: beine.map((b) => b.map(m)) };
}

const schritt = (u, weit, knie, arm, ellbogen) => { const q = u * TAU, bein = (w) => [weit * sin(w) + weit * .12, .12 + knie * ((1 + cos(w + .35)) / 2) ** 1.7, .3 * max(0, -sin(w))]; return { beine: [bein(q), bein(q + PI)], arme: [[-arm * sin(q), ellbogen], [arm * sin(q), ellbogen]] }; };

/** Haltungen; u läuft je Schrittpaar oder Takt von 0 bis 1. */
export const HALTUNG = {
  stehen: (u = 0) => ({ arme: [[.08 + .02 * sin(u * TAU), .12], [-.08 - .02 * sin(u * TAU), .12]], beine: [[.06, .02], [-.07, .02]] }),
  gehen: (u) => ({ ...schritt(u, .46, .75, .5, .35), lehnen: .05 }),
  rennen: (u) => ({ ...schritt(u, .92, 1.75, 1, 1.45), lehnen: .3, hoch: .05 * max(0, sin(u * TAU * 2 + .6)) }),
  zeigen: () => ({ arme: [[1.45, .1], [-.1, .15]], beine: [[.1, .02], [-.1, .02]], lehnen: .02 }),
  tragen: (u = 0) => ({ ...schritt(u, .4, .7, 0, 0), arme: [[.75, .85], [.6, 1]], lehnen: -.06 }),
  jubeln: (u = 0) => ({ arme: [[2.7 + .15 * sin(u * TAU), .15], [-2.7 - .15 * sin(u * TAU), -.15]], beine: [[.22, .1], [-.22, .1]], hoch: .06 * max(0, sin(u * TAU)) }),
  hocken: () => ({ arme: [[.9, .4], [.6, .5]], beine: [[1.25, 2.2], [.35, 1.95]], lehnen: .35 }),
  // Tanz: vier Arten, damit eine Gruppe nicht im Gleichschritt wackelt
  tanzen: (u, art = 0) => {
    const s = sin(u * TAU), c = cos(u * TAU), d = (1 - cos(u * TAU * 2)) / 2;
    return [
      { arme: [[2.5 + .35 * s, .5 + .3 * c], [-.5 - .4 * s, -.9]], beine: [[.25 + .12 * s, .35 * d + .1], [-.2 + .12 * s, .35 * d + .1]], lehnen: .12 * s, kopf: -.1 * s },
      { arme: [[2.2 + .5 * c, .7], [-2.2 - .5 * c, -.7]], beine: [[.3, .6 * d], [-.3, .6 * d]], lehnen: .06 * s, kopf: .12 * c, hoch: .03 * d },
      { arme: [[1.2 + .5 * s, 1.1], [-.9 + .5 * s, -.8]], beine: [[.7 * max(0, s) + .05, 1.1 * max(0, s)], [.7 * max(0, -s) - .05, 1.1 * max(0, -s)]], lehnen: -.08, kopf: .1 * s },
      { arme: [[2.9 + .12 * s, .1], [2.6 - .12 * s, .2]], beine: [[.12, .4 * d], [-.18, .4 * d]], lehnen: .1 + .05 * s, hoch: .05 * d }
    ][art % 4];
  }
};

/** Gelenk zwischen zwei Punkten bei zwei Gliedern der Länge l1 und l2. seite 1 knickt in Blickrichtung (Knie), -1 dagegen (Ellbogen). */
export function gelenk([ax, ay], [bx, by], l1, l2, seite = 1) {
  const d = Math.min(Math.hypot(bx - ax, by - ay), l1 + l2 - .001), w = Math.atan2(by - ay, bx - ax) - seite * Math.acos(max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  return [ax + cos(w) * l1, ay + sin(w) * l1];
}
/** Fahrrad mit Mensch von der Seite, Fahrt nach rechts. Maß: Radhalbmesser 1, Boden y = 0, Hinterrad bei x = 0. u zählt Kurbelumdrehungen. */
export function radfahrer(u = 0) {
  const kurbel = [1.25, -.95], huefte = [.7, -2.72], schulter = [1.5, -4.22], hand = [2.46, -3.12];
  const bein = (w) => { const f = [kurbel[0] + .5 * cos(w) - .08, kurbel[1] + .5 * sin(w) - .16]; return [huefte, gelenk(huefte, f, 1.32, 1.3), f, [f[0] + .44, f[1] + .1]]; };
  return { hinten: [0, -1], vorn: [3.2, -1], kurbel, pedale: [u * TAU, u * TAU + PI].map((w) => [[kurbel[0] + .5 * cos(w), kurbel[1] + .5 * sin(w)]]), sattel: [.7, -2.52], rohr: [.8, -2.2], lenkkopf: [2.62, -2.42], griff: [2.52, -3.06], huefte, schulter, hand, arm: [schulter, gelenk(schulter, hand, .8, .78, -1), hand], beine: [bein(u * TAU), bein(u * TAU + PI)], kopf: [1.98, -4.92] };
}

const weg = (g, p) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };

/** Strichmännchen. Füße auf (x, y), Größe in Punkten. o: farbe, lw, voll (gefüllter Kopf), spiegel */
export function strichmann(g, x, y, gross, haltung, { farbe = '#17191C', lw = 7, voll = false, spiegel = false, gesicht = null } = {}) {
  const j = gelenke(haltung, { kopf: .085, hals: .0, fuss: .045 }), s = gross;
  g.save(); g.translate(x, y); g.scale(spiegel ? -1 : 1, 1);
  g.strokeStyle = g.fillStyle = farbe; g.lineWidth = lw; g.lineCap = g.lineJoin = 'round';
  const m = (p) => p.map(([a, b]) => [a * s, b * s]);
  weg(g, m([j.huefte, j.schulter])); g.stroke();
  for (const b of j.beine) { weg(g, m(b)); g.stroke(); }
  for (const a of j.arme) { weg(g, m(a)); g.stroke(); }
  const [kx, ky] = [j.kopf[0] * s, j.kopf[1] * s], r = j.r * s;
  g.beginPath(); g.arc(kx, ky, r, 0, TAU); if (voll) g.fill(); g.stroke();
  if (gesicht) { g.translate(kx, ky); gesicht(g, r); }
  g.restore();
  return { kopf: [x + (spiegel ? -kx : kx), y + ky], haende: j.arme.map((a) => [x + (spiegel ? -1 : 1) * a[2][0] * s, y + a[2][1] * s]) };
}

/** Glied als Kegelstumpf mit runden Enden. */
function glied(p, [ax, ay], [bx, by], ra, rb) {
  const w = Math.atan2(by - ay, bx - ax), n = w + PI / 2;
  p.moveTo(ax + cos(n) * ra, ay + sin(n) * ra);
  p.arc(ax, ay, ra, n, n + PI); p.lineTo(bx - cos(n) * rb, by - sin(n) * rb); p.arc(bx, by, rb, n + PI, n + TAU); p.closePath();
}
/** Umrisse der Körperteile als Pfade in Punkten: { armH, beinH, rumpf, beinV, armV, kopf, hand…, j }. */
export function koerper(gross, haltung, { dick = 1, lang } = {}) {
  const j = gelenke(haltung, lang), s = gross, k = s * dick, m = ([x, y]) => [x * s, y * s], neu = (tu) => { const p = new Path2D(); tu(p); return p; };
  const arm = (a) => neu((p) => { glied(p, m(a[0]), m(a[1]), .027 * k, .022 * k); glied(p, m(a[1]), m(a[2]), .022 * k, .016 * k); });
  const bein = (b) => neu((p) => { glied(p, m(b[0]), m(b[1]), .044 * k, .032 * k); glied(p, m(b[1]), m(b[2]), .032 * k, .02 * k); });
  const schuh = (b) => neu((p) => glied(p, m(b[2]), m(b[3]), .022 * k, .016 * k));
  const hand = (a) => neu((p) => { const [x, y] = m(a[2]); p.arc(x, y, .021 * k, 0, TAU); });
  const rumpf = neu((p) => { const [hx, hy] = m(j.huefte), [sx, sy] = m(j.schulter), w = Math.atan2(sy - hy, sx - hx), n = w + PI / 2, q = (x, y, r) => [x + cos(n) * r, y + sin(n) * r]; const a = q(hx, hy, .05 * k), b = q(sx, sy, .062 * k), c = q(sx, sy, -.062 * k), d = q(hx, hy, -.05 * k); p.moveTo(...a); p.lineTo(...b); p.quadraticCurveTo(sx + cos(w) * .04 * k, sy + sin(w) * .04 * k, ...c); p.lineTo(...d); p.quadraticCurveTo(hx - cos(w) * .045 * k, hy - sin(w) * .045 * k, ...a); p.closePath(); });
  const hals = neu((p) => glied(p, m(j.schulter), m(j.kopf), .022 * k, .022 * k)), [kx, ky] = m(j.kopf);
  const kopf = neu((p) => p.ellipse(kx, ky, .055 * k, .068 * k, j.w * -1, 0, TAU));
  return { j, kopfbei: [kx, ky], kopf, hals, rumpf, armV: arm(j.arme[0]), armH: arm(j.arme[1]), beinV: bein(j.beine[0]), beinH: bein(j.beine[1]), schuhV: schuh(j.beine[0]), schuhH: schuh(j.beine[1]), handV: hand(j.arme[0]), handH: hand(j.arme[1]), haende: j.arme.map((a) => m(a[2])) };
}

/** Scherenschnitt in einer Farbe. o.vor(g, k) und o.nach(g, k) malen Mantel, Hut oder Haare dazu. */
export function schattenriss(g, x, y, gross, haltung, { farbe = '#17120F', dick = 1, spiegel = false, dreh = 0, lang, vor, nach } = {}) {
  const k = koerper(gross, haltung, { dick, lang });
  g.save(); g.translate(x, y); if (dreh) g.rotate(dreh); g.scale(spiegel ? -1 : 1, 1); g.fillStyle = g.strokeStyle = farbe; g.lineJoin = 'round'; g.lineWidth = gross * .014;
  if (vor) vor(g, k);
  g.stroke(k.rumpf);
  for (const t of ['armH', 'handH', 'beinH', 'schuhH', 'rumpf', 'hals', 'kopf', 'beinV', 'schuhV', 'armV', 'handV']) g.fill(k[t]);
  if (nach) nach(g, k);
  g.restore();
  return k;
}

/** Bunte Figur über den Malkasten K. farben = { hemd, hose, haut, haar, schuh } */
export function mensch(K, x, y, gross, haltung, { hemd = 'rot', hose = 'nacht', haut = 'haut', haar = 'braun', schuh = 'tinte', spiegel = false, dick = 1.1, frisur = 'kurz', nach } = {}) {
  const k = koerper(gross, haltung, { dick }), { g } = K, o = { weite: gross * .012 }, glied = { flach: true };
  g.save(); g.translate(x, y); g.scale(spiegel ? -1 : 1, 1);
  K.form(k.handH, haut, glied).form(k.armH, hemd, glied).form(k.schuhH, schuh, glied).form(k.beinH, hose, glied);
  K.form(k.schuhV, schuh, glied).form(k.beinV, hose, glied).form(k.hals, haut, glied).form(k.rumpf, hemd, o).form(k.kopf, haut, o);
  const [kx, ky] = k.kopfbei, r = gross * .06 * dick;
  g.save(); g.translate(kx, ky); g.rotate(-k.j.w);
  const h = new Path2D();
  if (frisur === 'lang') { h.moveTo(r * .75, -r * .5); h.quadraticCurveTo(r * .3, -r * 1.4, -r * .5, -r * 1.05); h.quadraticCurveTo(-r * 1.35, -r * .7, -r * 1.15, r * .8); h.quadraticCurveTo(-r * .9, r * 1.35, -r * .3, r * 1.1); h.quadraticCurveTo(-r * .5, r * .1, -r * .1, -r * .35); h.closePath(); }
  else if (frisur === 'dutt') { h.arc(-r * .75, -r * .95, r * .42, 0, TAU); h.moveTo(r * .8, -r * .45); h.quadraticCurveTo(r * .2, -r * 1.35, -r * .6, -r * .95); h.quadraticCurveTo(-r * 1.2, -r * .3, -r * .8, r * .35); h.quadraticCurveTo(-r * .4, -r * .2, 0, -r * .5); h.closePath(); }
  else { h.moveTo(r * .85, -r * .4); h.quadraticCurveTo(r * .5, -r * 1.35, -r * .3, -r * 1.2); h.quadraticCurveTo(-r * 1.15, -r * .95, -r * .95, r * .2); h.quadraticCurveTo(-r * .5, r * .1, -r * .45, -r * .45); h.quadraticCurveTo(r * .1, -r * .3, r * .85, -r * .4); h.closePath(); }
  K.form(h, haar, o);
  g.restore();
  K.form(k.armV, hemd, glied).form(k.handV, haut, glied);
  if (nach) nach(g, k);
  g.restore();
  return k;
}
