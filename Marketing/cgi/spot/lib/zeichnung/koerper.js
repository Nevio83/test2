// Strichzeichnung für die Bedienungsanleitung (anleitung.html): Drehkörper, Rohre, Tasse, Kapsel, Karton und die Kaffeepresse 86.
// Alles in Zentimetern, Blick senkrecht von vorn, um V.el Grad von oben. Koordinaten: b = [rechts, hoch, nach vorn].
// Gezeichnet wird von hinten nach vorn; jede Form erst als Umriss (Tinte), dann als Fläche darüber.
const D = Math.PI / 180;
export const TINTE = '#17191C', PAPIER = '#F3F1EA';
export const TON = {                                         // [oben, Seite, Schattenseite]
  weiss: ['#FFFFFF', '#F4F2EC', '#DFDCD2'], neu: ['#E0662F', '#C5450F', '#9C3109'], tinte: ['#43474E', '#26292E', '#17191C'],
  grau: ['#D8D5CB', '#C9C5B9', '#B3AFA3'], wasser: ['#EEF2F2', '#D3DADB', '#BCC5C7'], kaffee: ['#4A3022', '#2E1C13', '#1F120C'],
};
export const PRESSE_ECHT = {                                  // Farben vom Shopfoto
  stand: ['#5C5E68', '#43454E', '#33353D'], kopf: ['#34363B', '#17181B', '#0C0D0F'], deckel: ['#EF5257', '#DD3B41', '#B92A31'], schaft: ['#3A3B40', '#222327', '#141518'],
};
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const misch = (a, b, p) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * Math.max(0, Math.min(1, p))).toString(16).padStart(2, '0')).join(''); };
export const mischTon = (a, b, p) => a.map((c, i) => misch(c, b[i], p));
export const sicht = (cx, cy, s, el = 30) => ({ cx, cy, s, el, ce: Math.cos(el * D), se: Math.sin(el * D), lw: 5 });
export const pt = (V, b, phi, r, y = 0) => [V.cx + V.s * (b[0] + r * Math.sin(phi)), V.cy + V.s * (-(b[1] + y) * V.ce + (b[2] + r * Math.cos(phi)) * V.se)];
export const P = (V, p) => [V.cx + V.s * p[0], V.cy + V.s * (-p[1] * V.ce + p[2] * V.se)];
const N = 72;
export const ring = (V, b, r, y, a = 0, e = 2 * Math.PI, n = N) => Array.from({ length: n + 1 }, (_, i) => pt(V, b, a + (e - a) * i / n, r, y));
export function huelle(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo.at(-2), lo.at(-1), q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up.at(-2), up.at(-1), q) <= 0) up.pop(); up.push(q); }
  up.pop(); lo.pop(); return lo.concat(up);
}
export function weg(g, pts, zu = true) { pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (zu) g.closePath(); }
export function linie(g, pts, lw, farbe = TINTE, zu = false) { g.beginPath(); weg(g, pts, zu); g.lineWidth = lw; g.strokeStyle = farbe; g.lineJoin = g.lineCap = 'round'; g.stroke(); }
export function flaeche(g, pts, farbe) { g.beginPath(); weg(g, pts); g.fillStyle = farbe; g.fill(); }
// mehrere Flächen mit einem gemeinsamen Umriss
export function verbund(g, polys, farbe, lw) { polys.forEach((p) => linie(g, p, lw * 2, TINTE, true)); polys.forEach((p) => flaeche(g, p, farbe)); }
export function rohr(g, pts, dicke, farbe, lw) { linie(g, pts, dicke + 2 * lw, TINTE); linie(g, pts, dicke, farbe); }

/* Drehkörper: prof = [[Radius, Höhe], …] von unten nach oben */
export function dreh(g, V, b, prof, T, o = {}) {
  const lw = o.lw ?? V.lw, R = prof.map(([r, y]) => ring(V, b, r, y)), H = [];
  for (let i = 0; i < prof.length - 1; i++) H.push(huelle(R[i].concat(R[i + 1])));
  if (lw) H.forEach((h) => linie(g, h, lw * 2, TINTE, true));
  if (o.deckel !== false && lw) linie(g, R.at(-1), lw * 2, TINTE, true);
  const a = (o.schatten ?? 38) * D, sg = o.links ? -1 : 1;
  H.forEach((h, i) => {
    flaeche(g, h, T[1]);
    if (o.schatten !== 0) flaeche(g, ring(V, b, ...prof[i], sg * a, sg * Math.PI / 2, 14).concat(ring(V, b, ...prof[i + 1], sg * Math.PI / 2, sg * a, 14)), T[2]);
  });
  for (const j of o.falz || []) linie(g, ring(V, b, ...prof[j], -Math.PI / 2, Math.PI / 2, 40), lw * .62);
  if (o.deckel !== false) { flaeche(g, R.at(-1), T[0]); if (lw) linie(g, R.at(-1), lw * .8, TINTE, true); }
}
export const oval = (g, V, b, r, y, farbe, lw) => { const p = ring(V, b, r, y); if (farbe) flaeche(g, p, farbe); if (lw) linie(g, p, lw, TINTE, true); };

/* ---------- Kaffeepresse 86, Maße vom Shopfoto (Fuß 15,5 cm) ---------- */
const RB = 7.75, HK = 17.2, WAND = 1.35, PH0 = 47 * D, YA = 3.4, YB = 15.9;
const Ra = (y) => RB - y / HK * .7;
function lochkurve(V, b, dreh0, innen, mitte = 0) {                 // Öffnung im Mantel mit runden Ecken
  const k = [], rk = 1.7, rf = .9, q = (y) => Ra(y) - (innen ? WAND : 0), e = (cy, r, a0, a1, sg) => { for (let i = 0; i <= 10; i++) { const a = a0 + (a1 - a0) * i / 10, y = cy + r * Math.sin(a); k.push([sg * (PH0 - (r - r * Math.cos(a)) / 7.2), y]); } };
  e(YA + rf, rf, -Math.PI / 2, 0, 1); e(YB - rk, rk, 0, Math.PI / 2, 1);
  const oben = (sg0, sg1, y, f) => { for (let i = 1; i < 24; i++) k.push([(sg0 + (sg1 - sg0) * i / 24) * f, y]); };
  oben(1, -1, YB, PH0 - rk / 7.2); e(YB - rk, rk, Math.PI / 2, 0, -1); e(YA + rf, rf, 0, -Math.PI / 2, -1); oben(-1, 1, YA, PH0 - rf / 7.2);
  return k.map(([f, y]) => pt(V, b, f + dreh0 + mitte, q(y), y));
}
// Standfuß; inhalt(g) zeichnet, was auf dem Tassenplatz steht
export function stand(g, V, b, o = {}) {
  const lw = V.lw, T = o.ton || TON.weiss, K = o.kopfTon || T, d0 = (o.dreh ?? 0) * D, ri = (y) => Ra(y) - WAND;
  const vorn = lochkurve(V, b, d0, false), vornI = lochkurve(V, b, d0, true), hinten = lochkurve(V, b, d0, false, Math.PI), hintenI = lochkurve(V, b, d0, true, Math.PI);
  const mantel = huelle(ring(V, b, RB, 0).concat(ring(V, b, Ra(HK), HK)));
  const weit = [[-9e3, -9e3], [9e3, -9e3], [9e3, 9e3], [-9e3, 9e3]];
  g.save(); g.beginPath(); weg(g, vorn); g.clip();
  // Innenwand hinten, durch die hintere Öffnung sieht man hindurch
  const wand = huelle(ring(V, b, ri(YA), YA - 1).concat(ring(V, b, ri(HK), HK)));
  g.beginPath(); weg(g, wand); weg(g, hintenI); g.fillStyle = T[2]; g.fill('evenodd');
  g.save(); g.beginPath(); weg(g, hintenI); g.clip(); g.beginPath(); weg(g, weit); weg(g, hinten); g.fillStyle = T[1]; g.fill('evenodd'); linie(g, hinten, lw * .62, TINTE, true); g.restore();
  linie(g, hintenI, lw * .8, TINTE, true);
  // Boden und Tassenplatz mit Rillen
  oval(g, V, b, Ra(YA), YA, T[0], lw * .8);
  oval(g, V, b, ri(YA) - .1, YA, T[2], lw * .62);
  g.save(); g.beginPath(); weg(g, ring(V, b, ri(YA) - .1, YA)); g.clip(); oval(g, V, b, ri(YA) - .35, YA - .6, T[1], lw * .5);
  for (let i = -4; i <= 4; i++) { const x = i * 1.12, z = Math.sqrt(5.2 * 5.2 - x * x) * .86; const q = (u, w) => { const f = Math.atan2(u, w) + d0, r = Math.hypot(u, w); return pt(V, b, f, r, YA - .6); }; linie(g, [q(x, -z), q(x, z)], lw * .55); }
  g.restore();
  if (o.duese !== false) dreh(g, V, b, [[1.1, 15.3], [1.5, 15.5], [2.3, 16.2], [2.3, 17.4]], K, { deckel: false, lw: lw * .8 });
  if (o.inhalt) o.inhalt(g);
  g.restore();
  // Mantel vorn mit Öffnung
  linie(g, mantel, lw * 2, TINTE, true);
  g.beginPath(); weg(g, mantel); weg(g, vorn); g.fillStyle = T[1]; g.fill('evenodd');
  g.save(); g.beginPath(); weg(g, mantel); weg(g, vorn); g.clip('evenodd');
  flaeche(g, ring(V, b, RB, 0, 62 * D, Math.PI / 2, 12).concat(ring(V, b, Ra(HK), HK, Math.PI / 2, 62 * D, 12)), T[2]);
  for (const y of [14.6, YA + .25]) linie(g, ring(V, b, Ra(y), y, -Math.PI / 2, Math.PI / 2, 40), lw * .5);
  g.restore();
  // Schnittkante der vorderen Öffnung (Wandstärke)
  g.save(); g.beginPath(); weg(g, vorn); g.clip(); g.beginPath(); weg(g, weit); weg(g, vornI); g.fillStyle = T[0]; g.fill('evenodd');
  linie(g, vornI, lw * .62, TINTE, true); g.restore();
  linie(g, vorn, lw, TINTE, true);
  // Kopf
  dreh(g, V, b, [[7.05, HK], [6.75, 20.3], [5.1, 21.6]], K, { falz: [1], schatten: 40 });
  if (o.offen) {                                              // Kopf ohne Zylinder: Mulde mit Kapselhalter
    oval(g, V, b, 5.1, 21.6, K[0], lw * .8); oval(g, V, b, 4.65, 21.6, K[2], lw * .62);
    g.save(); g.beginPath(); weg(g, ring(V, b, 4.65, 21.6)); g.clip(); oval(g, V, b, 4.65, 20.6, K[1], lw * .5); g.restore();
    dreh(g, V, b, [[2.95, 20.6], [2.95, 21.8]], K, { lw: lw * .8 }); oval(g, V, b, 2.45, 21.8, TINTE, lw * .5);
  }
}
// Kapsel: b = Mitte der Unterkante; Deckel oben
export function kapsel(g, V, b, T, o = {}) {
  dreh(g, V, b, [[1.55, 0], [1.75, .25], [2.15, 3.3]], T, { deckel: false, lw: o.lw });
  if (o.rillen !== false) for (const f of [-62, -36, -12, 12, 36]) linie(g, [pt(V, b, f * D, 1.78, .5), pt(V, b, f * D, 2.12, 3.1)], (o.lw ?? V.lw) * .45);
  dreh(g, V, b, [[2.42, 3.3], [2.42, 3.55]], T, { lw: o.lw }); oval(g, V, b, 1.95, 3.55, null, (o.lw ?? V.lw) * .5);
}
// Kapsel im offenen Kopf, dy = Höhe über dem Sitz; was im Halter steckt, verdeckt dessen Rand
export function kapselImKopf(g, V, b, dy, T) {
  g.save(); if (dy < 3.4) { const a = ring(V, b, 2.5, 21.8, -Math.PI / 2, Math.PI / 2, 40); g.beginPath(); weg(g, [...a, [a.at(-1)[0] + 40, a.at(-1)[1]], [a.at(-1)[0] + 40, -9e3], [a[0][0] - 40, -9e3], [a[0][0] - 40, a[0][1]]]); g.clip(); }
  kapsel(g, V, [b[0], b[1] + 18.6 + dy, b[2]], T); g.restore();
}
/* Zylinder, klar: hinten() → Inhalt → vorn() */
const ZY = 21.6, ZO = 37.4, RZ = 3.55;
export function zylinder(g, V, b, o = {}) {
  const lw = V.lw, h = o.heben || 0, B = [b[0], b[1] + h, b[2]], neu = o.neu || 0, k = o.klar ?? 1;
  const prof = [[5.0, ZY], [5.0, ZY + .35], [4.35, ZY + .8], [3.8, ZY + 1.5], [RZ, ZY + 2.6], [RZ, ZO]];
  const polys = prof.slice(1).map((p, i) => huelle(ring(V, B, ...prof[i]).concat(ring(V, B, ...p))));
  const glas = misch('#FFFFFF', TON.neu[1], neu);
  // hinten
  polys.forEach((p) => linie(g, p, lw * 2, TINTE, true)); linie(g, ring(V, B, RZ, ZO), lw * 2, TINTE, true);
  g.save(); g.globalAlpha = neu > 0 ? 1 : .86; polys.forEach((p) => flaeche(g, p, glas)); g.restore();
  flaeche(g, ring(V, B, RZ, ZO), misch('#ECE9E0', TON.neu[2], neu)); linie(g, ring(V, B, RZ, ZO, Math.PI / 2, Math.PI * 1.5, 40), lw * .8);
  linie(g, ring(V, B, RZ - .3, ZY + 1.2), lw * .45, misch('#A9A599', TINTE, neu));
  if (o.inhalt) { g.save(); g.beginPath(); weg(g, huelle(ring(V, B, RZ, ZY + 1).concat(ring(V, B, RZ, ZO + 30)))); g.clip(); o.inhalt(g, B); g.restore(); }
  // vorn: Glanz, Marken, Rand
  g.save(); g.globalAlpha = .34 * k * (1 - neu); flaeche(g, ring(V, B, RZ, ZY + 2.6, -58 * D, -40 * D, 8).concat(ring(V, B, RZ, ZO, -40 * D, -58 * D, 8)), '#FFFFFF'); flaeche(g, ring(V, B, RZ, ZY + 2.6, 28 * D, 50 * D, 8).concat(ring(V, B, RZ, ZO, 50 * D, 28 * D, 8)), '#FFFFFF'); g.restore();
  const mf = o.markenFarbe || TINTE;
  if (o.marken !== false) for (const y of [25.6, 28.6, 31.6]) linie(g, ring(V, B, RZ, y, -14 * D, 16 * D, 8), lw * .7, mf);
  linie(g, ring(V, B, RZ, ZO, -Math.PI / 2, Math.PI / 2, 40), lw * .8);
  linie(g, ring(V, B, RZ, ZY + 2.6, -Math.PI / 2, Math.PI / 2, 40), lw * .4, misch('#8D897E', TINTE, neu));
  linie(g, ring(V, B, 5.0, ZY + .35, -Math.PI / 2, Math.PI / 2, 40), lw * .5);
}
export const wasser = (g, V, B, y1, T = TON.wasser) => { if (y1 <= ZY + 1.3) return; dreh(g, V, B, [[3.25, ZY + 1.2], [3.25, y1]], T, { lw: V.lw * .5 }); };
// Kolben: h = Abstand über der untersten Stellung
export function kolben(g, V, b, h, T, o = {}) {
  const B = [b[0], b[1] + h, b[2]], S = o.schaft || T, De = o.deckelTon || T, lw = V.lw;
  if (o.teil !== 'deckel') { dreh(g, V, B, [[3.2, 21.9], [3.3, 22.2], [3.3, 23.5], [3.2, 23.7]], De, { deckel: true, lw: lw * .8, falz: [2] }); dreh(g, V, B, [[3.05, 23.7], [3.05, 37.6]], S, { deckel: false, lw: lw * .8 }); }
  if (o.teil !== 'schaft') dreh(g, V, B, [[4.6, 37.55], [4.78, 37.8], [4.7, 39.2], [4.4, 39.6], [3.4, 39.85], [2, 39.95]], De, { falz: [2], schatten: 42 });
}
/* Tasse mit Henkel, voll = 0…1 */
export function tasse(g, V, b, o = {}) {
  const T = o.ton || TON.weiss, lw = V.lw, f = (o.henkel ?? 78) * D, prof = [[2.5, 0], [2.7, .25], [3.35, 3], [3.75, 8.2]], he = [];
  for (let i = 0; i <= 18; i++) { const a = Math.PI * i / 18; he.push(pt(V, b, f, 3.3 + 2.35 * Math.sin(a), 4.35 + 2.35 * Math.cos(a))); }
  const vorn = Math.cos(f) > .35;
  if (!vorn) rohr(g, he, .85 * V.s, T[1], lw);
  dreh(g, V, b, prof, T, { deckel: false });
  if (vorn) rohr(g, he, .85 * V.s, T[1], lw);
  oval(g, V, b, 3.75, 8.2, T[0], lw); oval(g, V, b, 3.4, 8.2, T[2], lw * .6);
  if (o.voll > .02) { const y = .6 + 6.6 * o.voll, r = 2.45 + 1.0 * o.voll; g.save(); g.beginPath(); weg(g, ring(V, b, 3.4, 8.2)); g.clip(); oval(g, V, b, r, y, TON.kaffee[1], 0); g.beginPath(); weg(g, ring(V, b, r * .78, y, 200 * D, 250 * D, 10), false); g.lineWidth = lw * .7; g.strokeStyle = '#8A6A55'; g.lineCap = 'round'; g.stroke(); g.restore(); }
}
export const strahl = (g, V, b, y0, y1, dicke, farbe, lw = V.lw * .6) => { const a = P(V, [b[0], b[1] + y0, b[2]]), e = P(V, [b[0], b[1] + y1, b[2]]); if (e[1] - a[1] > 2) rohr(g, [a, e], dicke, farbe, lw); };
/* Kanne, gekippt um w Grad um die Tülle; sp = Bildpunkt der Tüllenspitze; o.links: Tülle zeigt nach links */
export function kanne(g, V, sp, w, T, o = {}) {
  const lw = V.lw, b = [0, 0, 0], VV = { ...V, cx: 0, cy: 0 }, prof = [[4.3, 0], [4.6, .5], [4.6, 1], [3.9, 9], [3.7, 11.6]];
  const tip = pt(VV, b, Math.PI / 2, 6.6, 12.2), he = [];
  for (let i = 0; i <= 18; i++) { const a = Math.PI * i / 18; he.push(pt(VV, b, -Math.PI / 2, 3.7 + 3.4 * Math.sin(a) ** .8, 6 + 4.3 * Math.cos(a))); }
  g.save(); g.translate(sp[0], sp[1]); if (o.links) g.scale(-1, 1); g.rotate(w * D); g.translate(-tip[0], -tip[1]);
  rohr(g, he, 1.0 * V.s, T[1], lw);
  // Tülle
  const tu = [pt(VV, b, 60 * D, 3.9, 8.4), pt(VV, b, 88 * D, 4.4, 9.4), tip, pt(VV, b, 128 * D, 3.7, 11.6), pt(VV, b, 60 * D, 3.7, 11.6)];
  dreh(g, VV, b, prof, T, { falz: [2], deckel: false, links: o.links });
  linie(g, tu, lw * 2, TINTE, true); flaeche(g, tu, T[1]);
  oval(g, VV, b, 3.7, 11.6, T[0], lw * .8); oval(g, VV, b, 3.3, 11.6, T[2], lw * .5);
  g.restore();
}
/* Karton, über Eck gesehen; auf = 0…1 klappt die Laschen auf */
export function karton(g, V, b, m, auf, o = {}) {
  const lw = V.lw, [w, h] = m, c = w / Math.SQRT2 * 1, T = o.ton || ['#E9DFCB', '#DBCDB2', '#C7B695'];
  const E = (u, y, z) => P(V, [b[0] + u, b[1] + y, b[2] + z]), L = [-c, 0], Vn = [0, c], Re = [c, 0], Hi = [0, -c];
  const A = (k, y) => E(k[0], y, k[1]);
  const klappe = (k1, k2, n, a) => { const l = w * .52, u = [n[0] * Math.cos(a), Math.sin(a), n[1] * Math.cos(a)], q = (k, f) => E(k[0] + u[0] * l * f, h + u[1] * l * f, k[1] + u[2] * l * f); return [A(k1, h), A(k2, h), q(k2, 1), q(k1, 1)]; };
  const r2 = Math.SQRT1_2, win = (180 - 235 * auf) * D;                                // 180° = zu, −55° = hängt außen
  const kl = [[L, Hi, [-r2, -r2]], [Hi, Re, [r2, -r2]], [L, Vn, [-r2, r2]], [Vn, Re, [r2, r2]]];
  if (o.teil !== 'vorn') {
    if (auf > .02) { flaeche(g, [A(L, h), A(Hi, h), A(Re, h), A(Vn, h)], T[2]); linie(g, [A(L, h), A(Hi, h), A(Re, h)], lw); linie(g, [A(Hi, h), A(Hi, h - 6)], lw * .6);
      for (const [p, q, n] of kl.slice(0, 2)) { const f = klappe(p, q, n, win); flaeche(g, f, T[0]); linie(g, f, lw, TINTE, true); } }
  }
  if (o.teil !== 'hinten') {
    const li = [A(L, 0), A(Vn, 0), A(Vn, h), A(L, h)], re = [A(Vn, 0), A(Re, 0), A(Re, h), A(Vn, h)];
    flaeche(g, li, T[1]); linie(g, li, lw, TINTE, true); flaeche(g, re, T[2]); linie(g, re, lw, TINTE, true);
    if (o.schein) o.schein(g, (x, y) => { const f = x; return E(0 + c * f, h * y, c * (1 - f)); });
    if (auf <= .02) { const d = [A(L, h), A(Hi, h), A(Re, h), A(Vn, h)]; flaeche(g, d, T[0]); linie(g, d, lw, TINTE, true); const m1 = [-c / 2, -c / 2], m2 = [c / 2, c / 2]; const s = .1, q = (k, dx) => A([k[0] + dx * r2 * w * .12, k[1] - dx * r2 * w * .12], h); flaeche(g, [q(m1, -1), q(m1, 1), q(m2, 1), q(m2, -1)], TON.neu[1]); linie(g, [q(m1, -1), q(m1, 1), q(m2, 1), q(m2, -1)], lw * .6, TINTE, true); }
    else for (const [p, q, n] of kl.slice(2)) { const f = klappe(p, q, n, win); flaeche(g, f, T[0]); linie(g, f, lw, TINTE, true); }
  }
}
/* Stecker (Schuko, gezeichnet): Kabel kommt von oben */
export function stecker(g, x, y, s, w) {
  g.save(); g.translate(x, y); g.rotate(w); const lw = 5;
  for (const d of [-.95, .95]) rohr(g, [[d * s, 3.6 * s], [d * s, 5.6 * s]], .5 * s, '#C9C5B9', lw);
  const k = [[-1.95 * s, 1.1 * s], [-1.15 * s, 0], [1.15 * s, 0], [1.95 * s, 1.1 * s], [1.95 * s, 3.6 * s], [-1.95 * s, 3.6 * s]];
  linie(g, k, lw * 2.6, TINTE, true); flaeche(g, k, TON.weiss[1]); linie(g, k, lw * .1, TON.weiss[1], true);
  flaeche(g, [[1.0 * s, .2 * s], [1.95 * s, 1.1 * s], [1.95 * s, 3.6 * s], [1.0 * s, 3.6 * s]], TON.weiss[2]);
  linie(g, [[-1.95 * s, 2.7 * s], [1.95 * s, 2.7 * s]], lw * .7);
  for (const q of [.55, -.1, -.75]) rohr(g, [[-.42 * s, q * s - .35 * s], [.42 * s, q * s - .35 * s]], .32 * s, TON.weiss[1], lw * .7);
  g.restore();
}
export const dampf = (g, x, y, t, lw, n = 3, farbe = TINTE) => { for (let i = 0; i < n; i++) { const p = []; for (let k = 0; k <= 14; k++) p.push([x + (i - (n - 1) / 2) * 34 + 9 * Math.sin(k * .55 + t * 5 + i), y - k * 5.4]); linie(g, p, lw, farbe); } };
export const punktlinie = (g, a, e, p = 1, lw = 5) => { if (p <= 0) return; g.save(); g.setLineDash([.1, lw * 2.9]); g.lineCap = 'round'; g.lineWidth = lw; g.strokeStyle = TINTE; g.beginPath(); g.moveTo(...a); g.lineTo(a[0] + (e[0] - a[0]) * p, a[1] + (e[1] - a[1]) * p); g.stroke(); g.restore(); };
/* Faust am Griff, Arm kommt von rechts (o.links: von links). (x, y) = Mitte des Griffs, s = Pixel je cm */
export function faust(g, x, y, s, o = {}) {
  const lw = o.lw ?? 5, haut = o.haut || '#FFFFFF', A = o.aermel || TON.neu, k = (pts, d, f = haut) => rohr(g, pts.map(([a, b]) => [a * s, b * s]), d * s, f, lw);
  g.save(); g.translate(x, y); if (o.links) g.scale(-1, 1); g.rotate((o.w ?? 9) * D);
  const arm = [[7.3, -2.35], [60, -3.4], [60, 3.6], [7.3, 2.35]].map(([a, b]) => [a * s, b * s]);              // Ärmel
  linie(g, arm, lw * 2, TINTE, true); flaeche(g, arm, A[1]); flaeche(g, [[7.3, 1.0], [60, 1.3], [60, 3.6], [7.3, 2.35]].map(([a, b]) => [a * s, b * s]), A[2]);
  const hand = []; for (const [cx, cy, r, a, e] of [[1.9, -.95, 1.7, 180, 270], [6.4, -.55, 1.35, 270, 360], [6.4, .55, 1.35, 0, 90], [1.9, 1.05, 1.7, 90, 180]]) for (let i = 0; i <= 8; i++) { const f = (a + (e - a) * i / 8) * D; hand.push([(cx + r * Math.cos(f)) * s, (cy + r * Math.sin(f)) * s]); }
  linie(g, hand, lw * 2, TINTE, true); flaeche(g, hand, haut);
  const b = [[7.05, -2.75], [8.35, -2.85], [8.35, 2.85], [7.05, 2.75]].map(([a, q]) => [a * s, q * s]); linie(g, b, lw * 2, TINTE, true); flaeche(g, b, A[0]);
  k([[2.9, -2.35], [1.0, -2.95], [-.55, -2.75]], 1.18);                                                        // Daumen
  [[-1.62, 2.35], [-.48, 2.6], [.66, 2.55], [1.72, 2.2]].forEach(([q, l], i) => k([[-1.0 + (i === 3 ? .25 : 0), q], [l, q]], 1.02 - (i === 3 ? .12 : 0)));   // Finger
  g.restore();
}
