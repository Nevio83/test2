// Pixel-Baukasten für Maios-Spots im Look eines alten Rollenspiels (25.12.2026).
// Bild: 180 × 320 Farbnummern, erst bei der Ausgabe werden daraus Farben (× 6 = 1080 × 1920). Licht ist eine zweite Ebene mit Stufen 0 (Nacht) bis 4 (hell):
// Jede Farbe hat je Stufe einen festen Ton, Übergänge entstehen durch Punktraster statt durch Verläufe. Farben ab EIGEN leuchten selbst und bleiben immer gleich.
import { ZEICHEN, FETT } from './zeichen.js';
export const B = 180, H = 320, GROB = 6, LEER = 255;

/* ---------- Farben: Packzettel (Papier, Tinte, Orange) plus Haus, Haut, Katze ---------- */
const TAFEL = {
  tinte: '#17191C', schatten: '#0E0F13', grau1: '#2C3038', grau2: '#474B52', grau3: '#757A82', grau4: '#A8ABAC', linie: '#D3CFC2', papier2: '#E8E5DB', papier: '#F3F1EA', weiss: '#FFFFFF',
  orange1: '#6E2208', orange2: '#B83A0B', orange3: '#DE5A1C', orange4: '#F58A3C', orange5: '#FFBE7A',
  petrol0: '#12313A', petrol1: '#1B4650', petrol2: '#28626B', petrol3: '#3F8488', petrol4: '#6FAEAB', petrol5: '#A9D4CB',
  holz0: '#331C16', holz1: '#4E2C1E', holz2: '#70432A', holz3: '#965F3A', holz4: '#BD8350', holz5: '#E0AF78',
  haut0: '#7A3B2E', haut1: '#A85C43', haut2: '#D58B65', haut3: '#F2B68C', haut4: '#FFD9B5', wange: '#E88570',
  haar0: '#1F1417', haar1: '#3A2226', haar2: '#5C3632', haar3: '#87523F', haar4: '#B87C55',
  stein0: '#2A2226', stein1: '#46363A', stein2: '#6A504E', stein3: '#8C6D63', stein4: '#B2917F', putz1: '#8F877C', putz2: '#B5AC9E', putz3: '#D2C9BA',
  gruen0: '#16302C', gruen1: '#25503F', gruen2: '#3C7A4C', gruen3: '#6BA856', gruen4: '#ADD36F',
  blau0: '#1A2440', blau1: '#2A3D6B', blau2: '#3F62A0', blau3: '#6D94CC', blau4: '#A9C8EA',
  katze0: '#15161D', katze1: '#272934', katze2: '#40434F', katze3: '#626674', katze4: '#8E93A0', katze5: '#C5C9D0', rosa: '#E9969A',
  gold0: '#6B4310', gold1: '#A8701A', gold2: '#DDA427', gold3: '#FFD554', gold4: '#FFF2B4',
  erde0: '#241A1C', erde1: '#37272A', erde2: '#4C3737', erde3: '#67504B', knochen: '#D9CDB4',
  himmel0: '#0B0E1C', himmel1: '#121830', himmel2: '#1C2749', himmel3: '#2C3D6C', himmel4: '#4A6096', mond1: '#B9C8EA', mond2: '#E9F0FF', rot1: '#8E1F1B', rot2: '#D63A2C',
};
const SELBST = {                                                      // leuchtet selbst, Licht ändert nichts
  sTinte: '#17191C', sPapier: '#F3F1EA', sPapier2: '#E8E5DB', sWeiss: '#FFFFFF', sGrau: '#474B52', sGrau2: '#A8ABAC', sOrange: '#B83A0B', sOrange2: '#E8641F', sOrange3: '#FF9A3D', sGelb: '#FFD554', sCreme: '#FFF6D2', sRot: '#FF4A38', sGruen: '#5BEB74',
  sNacht: '#0B0E1C', sNacht2: '#121830', sBlau: '#4A6096', sMond: '#CBD8F5', sTv1: '#7CC6E8', sTv2: '#C6F0FF', sAuge: '#F4F7D0', sAuge2: '#B7E04A', sPetrol: '#28626B', sPetrol2: '#1B4650', sPetrol3: '#3F8488', sDunkel: '#090B14',
};
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), namen = [...Object.keys(TAFEL), ...Object.keys(SELBST)];
export const EIGEN = Object.keys(TAFEL).length, F = Object.fromEntries(namen.map((n, i) => [n, i]));
export const RGB = [...Object.values(TAFEL), ...Object.values(SELBST)].map(rgb);
export const reihe = (n, von, bis) => Array.from({ length: bis - von + 1 }, (_, i) => F[n + (von + i)]);
const hell = ([r, g, b]) => (.3 * r + .59 * g + .11 * b) / 255, misch = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), voll = ([r, g, b]) => (255 << 24) | (Math.round(Math.min(255, b)) << 16) | (Math.round(Math.min(255, g)) << 8) | Math.round(Math.min(255, r));
export const STUFEN = 5, LUT = Array.from({ length: STUFEN }, (_, s) => { const L = new Uint32Array(256); RGB.forEach((c, i) => { L[i] = voll(i >= EIGEN ? c : stufe(c, s)); }); return L; });
function stufe(c, s) {
  const l = hell(c), nacht = misch([8, 10, 22], [46, 62, 108], Math.pow(l, .85));
  if (s === 0) return nacht;
  if (s === 1) return misch(nacht, [c[0] * .42, c[1] * .46, c[2] * .62], .72);
  if (s === 2) return [c[0] * .68, c[1] * .69, c[2] * .76];
  if (s === 3) return c;
  return misch([c[0] * 1.08 + 10, c[1] * 1.05 + 8, c[2] * .98 + 2], [255, 244, 205], .10 + .10 * l);
}

/* ---------- Zahlen ---------- */
export const eng = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, anteil = (t, a, b) => eng((t - a) / (b - a || 1e-6));
export const weich = (x) => x * x * (3 - 2 * x), auslauf = (x) => 1 - (1 - x) ** 3, anlauf = (x) => x * x * x;
export const zufall = (x, y = 0, z = 0) => { let h = (x * 374761393 + y * 668265263 + z * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const RASTER = (() => { let m = [0]; for (let n = 1; n < 8; n *= 2) { const q = new Array(4 * n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = m[y * n + x] * 4; q[y * 2 * n + x] = v; q[y * 2 * n + x + n] = v + 2; q[(y + n) * 2 * n + x] = v + 3; q[(y + n) * 2 * n + x + n] = v + 1; } m = q; } return m.map((v) => (v + .5) / 64); })();
export const punkt = (x, y) => RASTER[(y & 7) * 8 + (x & 7)];

/* ---------- Zeichenfläche ---------- */
export class Flaeche {
  constructor(b = B, h = H, f = LEER) { this.b = b; this.h = h; this.d = new Uint8Array(b * h).fill(f); this.ox = this.oy = 0; }
  fuelle(c) { this.d.fill(c); return this; }
  px(x, y, c) { x = Math.round(x) + this.ox; y = Math.round(y) + this.oy; if (c === LEER || c == null || x < 0 || y < 0 || x >= this.b || y >= this.h) return; this.d[y * this.b + x] = c; }
  frei(x, y) { this.d[y * this.b + x] = LEER; }
  an(x, y) { x += this.ox; y += this.oy; return x < 0 || y < 0 || x >= this.b || y >= this.h ? LEER : this.d[y * this.b + x]; }
  kasten(x, y, b, h, c) { x = Math.round(x); y = Math.round(y); const f = typeof c === 'function'; for (let j = 0; j < Math.round(h); j++) for (let i = 0; i < Math.round(b); i++) this.px(x + i, y + j, f ? c(x + i, y + j, i, j) : c); return this; }
  rahmen(x, y, b, h, c, d = 1) { this.kasten(x, y, b, d, c); this.kasten(x, y + h - d, b, d, c); this.kasten(x, y, d, h, c); this.kasten(x + b - d, y, d, h, c); return this; }
  linie(x0, y0, x1, y1, c, d = 1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
    for (;;) { if (d === 1) this.px(x0, y0, c); else this.scheibe(x0, y0, d / 2, c); if (x0 === x1 && y0 === y1) break; const q = 2 * e; if (q >= dy) { e += dy; x0 += sx; } if (q <= dx) { e += dx; y0 += sy; } } return this;
  }
  scheibe(cx, cy, r, c) { return this.oval(cx, cy, r, r, c); }
  oval(cx, cy, rx, ry, c) {                                            // c: Farbe oder Funktion (nx, ny, x, y)
    const f = typeof c === 'function'; for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) { const nx = (x - cx) / (rx + .35), ny = (y - cy) / (ry + .35); if (nx * nx + ny * ny <= 1) this.px(x, y, f ? c(nx, ny, x, y) : c); } return this;
  }
  form(P, c) {                                                         // Vieleck
    const f = typeof c === 'function', ys = P.map((p) => p[1]); for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      const X = []; for (let i = 0; i < P.length; i++) { const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length], yy = y + .001; if ((ay <= yy) !== (by <= yy)) X.push(ax + (yy - ay) / (by - ay) * (bx - ax)); }
      X.sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) for (let x = Math.ceil(X[i] - .5); x <= Math.floor(X[i + 1] + .5); x++) this.px(x, y, f ? c(x, y) : c);
    } return this;
  }
  bogen(P, c, d = 1, n = 24) {                                         // Bézierkurve durch 3 oder 4 Punkte
    let v = null; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, q = P.length === 3 ? [0, 1].map((k) => u * u * P[0][k] + 2 * u * t * P[1][k] + t * t * P[2][k]) : [0, 1].map((k) => u ** 3 * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t ** 3 * P[3][k]); if (v) this.linie(v[0], v[1], q[0], q[1], c, d); v = q; } return this;
  }
  setze(q, x, y, o = {}) {                                             // Bildchen einsetzen: spiegeln, umfärben, ausschneiden
    x = Math.round(x); y = Math.round(y); const { spiegel, farbe, nur } = o; for (let j = 0; j < q.h; j++) for (let i = 0; i < q.b; i++) { let c = q.d[j * q.b + (spiegel ? q.b - 1 - i : i)]; if (c === LEER) continue; if (farbe) c = typeof farbe === 'function' ? farbe(c, i, j) : farbe[c] ?? c; if (nur && !nur(x + i, y + j)) continue; this.px(x + i, y + j, c); } return this;
  }
  gross(q, cx, cy, k, farbe) {                                         // Bildchen vergrößert oder verkleinert um seine Mitte einsetzen
    const b = Math.round(q.b * k), h = Math.round(q.h * k), x0 = Math.round(cx - b / 2), y0 = Math.round(cy - h / 2); for (let j = 0; j < h; j++) for (let i = 0; i < b; i++) { const c = q.d[Math.min(q.h - 1, Math.floor((j + .5) / k)) * q.b + Math.min(q.b - 1, Math.floor((i + .5) / k))]; if (c !== LEER) this.px(x0 + i, y0 + j, farbe ? farbe(c) : c); } return this;
  }
  umriss(c, ecken = false) {                                           // Kontur außen herum
    const a = this.d.slice(), { b, h } = this, N = ecken ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) if (a[y * b + x] === LEER && N.some(([i, j]) => { const X = x + i, Y = y + j; return X >= 0 && Y >= 0 && X < b && Y < h && a[Y * b + X] !== LEER; })) this.d[y * b + x] = c; return this;
  }
}
export function kugel(reihe_, o = {}) {                                // Farbreihe wie auf einer Kugel beleuchtet, mit Raster an den Übergängen
  const { lx = -.45, ly = -.6, lz = .66, raster = .55, kontrast = 1, plus = 0 } = o, n = reihe_.length; return (nx, ny, x, y) => { const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), l = eng((nx * lx + ny * ly + nz * lz) * .5 * kontrast + .5 + plus) * (n - .01) - .5; return reihe_[eng(Math.floor(l + .5 + (punkt(x, y) - .5) * raster), 0, n - 1)]; };
}
export const verlauf = (reihe_, wert, raster = 1) => (x, y) => { const v = eng(wert(x, y)) * (reihe_.length - 1); return reihe_[eng(Math.floor(v + .5 + (punkt(x, y) - .5) * raster), 0, reihe_.length - 1)]; };
export function bildchen(zeilen, plan) {                               // Bildchen aus Textzeilen
  const h = zeilen.length, b = Math.max(...zeilen.map((z) => z.length)), f = new Flaeche(b, h); zeilen.forEach((z, y) => { for (let x = 0; x < z.length; x++) { if (z[x] === '.' || z[x] === ' ') continue; const c = plan[z[x]]; if (c === undefined) throw new Error('Zeichen ' + z[x] + ' fehlt im Plan'); f.d[y * b + x] = c; } }); return f;
}
export function neu(b, h, male, kontur) { const f = new Flaeche(b, h); male(f); if (kontur !== undefined) f.umriss(kontur); return f; }

/* ---------- Schrift ---------- */
const lies = ([o, s]) => { const r = s.split('/'); return { o, b: r[0].length, r: r.map((q) => [...q].map((c) => c === '#')) }; };
const GL = Object.fromEntries(Object.entries(ZEICHEN).map(([z, q]) => [z, lies(q)])), fett = {};
for (const [z, g] of Object.entries(GL)) { const b = g.b + 1; fett[z] = FETT[z] ? lies(FETT[z]) : { o: g.o, b, r: g.r.map((q) => Array.from({ length: b }, (_, i) => !!(q[i] || q[i - 1]))) }; } fett[' '] = { o: 0, b: 3, r: [[]] };
const satz = (o) => o.duenn ? GL : fett;
export function breite(s, o = {}) { const g = satz(o), k = o.gross || 1; let b = 0; for (const z of s) b += ((g[z] || g['?']).b + 1) * k; return Math.max(0, b - k); }
export function schrift(f, s, x, y, c, o = {}) {                       // o: gross, duenn, schatten, kontur, mitte, rechts; c Farbe oder Funktion (Zeile 0–6)
  const g = satz(o), k = o.gross || 1; if (o.mitte) x -= Math.round(breite(s, o) / 2); if (o.rechts) x -= breite(s, o);
  const male = (dx, dy, farbe) => { let X = x + dx; for (const z of s) { const q = g[z] || g['?']; q.r.forEach((r, j) => r.forEach((an, i) => { if (an) f.kasten(X + i * k, y + dy + (j + q.o) * k, k, k, typeof farbe === 'function' ? farbe(j + q.o, X + i * k, y + (j + q.o) * k) : farbe); })); X += (q.b + 1) * k; } };
  if (o.kontur !== undefined) { const d = o.dick || 1; for (let j = -d; j <= d; j++) for (let i = -d; i <= d; i++) if (i || j) male(i, j, o.kontur); if (o.fall) for (let i = -d; i <= d; i++) for (let j = 1; j <= o.fall; j++) male(i, d + j, o.kontur); }
  if (f.texte && !o.deko) f.texte.push({ s, x0: x * GROB, x1: (x + breite(s, o)) * GROB, y0: y * GROB, y1: (y + 7 * k) * GROB, px: 60 * k });
  if (o.schatten !== undefined) male(1, 1, o.schatten); male(0, 0, c); return x + breite(s, o);
}
export function umbruch(s, b, o = {}) { const L = []; for (const teil of s.split('\n')) { let z = ''; for (const w of teil.split(' ')) { const n = z ? z + ' ' + w : w; if (breite(n, o) > b && z) { L.push(z); z = w; } else z = n; } L.push(z); } return L; }

/* ---------- Fenster im Packzettel-Look ---------- */
export function fenster(f, x, y, b, h, o = {}) {
  if (o.schatten !== false) for (let j = 0; j < h; j++) for (let i = 0; i < b; i++) if (i >= b - 3 || j >= h - 3) if ((i + j) & 1) f.px(x + i + 3, y + j + 3, F.sTinte);
  f.kasten(x, y, b, h, F.sTinte); f.kasten(x + 2, y + 2, b - 4, h - 4, o.grund ?? F.sPapier); if (o.linie !== false) f.rahmen(x + 3, y + 3, b - 6, h - 6, F.sPapier2);
}
export function pille(f, x, y, s, dunkel, o = {}) { const b = breite(s, o) + 8; f.kasten(x, y, b, 12, F.sTinte); if (!dunkel) f.kasten(x + 1, y + 1, b - 2, 10, o.grund ?? F.sPapier); schrift(f, s, x + 4, y + 2, dunkel ? F.sWeiss : o.farbe ?? F.sTinte, o); return b; }

/* ---------- Ausgabe ---------- */
export function einfaerben(f, licht, ui, ziel, blende = 0, blick = null) {   // ziel: Uint32Array(B × H); blende 0–1 dunkelt in vier Schritten ab
  const q = Math.round(blende * 4) / 4;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < B; x++, i++) {
    let c; if (ui && ui.d[i] !== LEER) c = LUT[3][ui.d[i]];
    else { const l = licht ? licht[i] : 3, s = l <= 0 ? 0 : l >= STUFEN - 1 ? STUFEN - 1 : Math.floor(l) + (punkt(x, y) < l - Math.floor(l) ? 1 : 0); c = LUT[s][f.d[i] === LEER ? 0 : f.d[i]]; if (q) c = (255 << 24) | (((c >> 16 & 255) * (1 - q)) << 16) | (((c >> 8 & 255) * (1 - q)) << 8) | ((c & 255) * (1 - q)); }
    ziel[i] = c;
  }
}

/* ---------- Licht: Stufen 0 bis 4 je Bildpunkt ---------- */
export class Licht {
  constructor() { this.d = new Float32Array(B * H); }
  alles(v) { this.d.fill(v); return this; }
  feld(x0, y0, b, h, v) { for (let y = Math.max(0, Math.round(y0)); y < Math.min(H, y0 + h); y++) for (let x = Math.max(0, Math.round(x0)); x < Math.min(B, x0 + b); x++) this.d[y * B + x] = Math.max(this.d[y * B + x], v); return this; }
  kreis(cx, cy, r, v, rand = .5, grenze = null) { const [g0, g1] = grenze || [0, H]; for (let y = Math.max(0, g0, Math.floor(cy - r)); y < Math.min(H, g1, cy + r + 1); y++) for (let x = Math.max(0, Math.floor(cx - r)); x < Math.min(B, cx + r + 1); x++) { const q = Math.hypot(x - cx, y - cy) / r; if (q < 1) { const l = v * (1 - weich(anteil(q, 1 - rand, 1))), i = y * B + x; if (l > this.d[i]) this.d[i] = l; } } return this; }
  kegel(ox, oy, winkel, halb, lang, v, grenze = null) {                 // Strahl einer Lampe
    const [g0, g1] = grenze || [0, H]; for (let y = Math.max(0, g0); y < Math.min(H, g1); y++) for (let x = 0; x < B; x++) { const dx = x - ox, dy = y - oy, r = Math.hypot(dx, dy); if (r > lang) continue; let w = Math.abs(Math.atan2(dy, dx) - winkel); if (w > Math.PI) w = 2 * Math.PI - w; if (w > halb * 1.25) continue; const l = v * (1 - weich(anteil(w, halb * .8, halb * 1.25))) * (1 - anteil(r, lang * .45, lang) ** 1.5) , i = y * B + x; if (l > this.d[i]) this.d[i] = l; } return this;
  }
}

/* ---------- Foto als Pixelbild ---------- */
export function ausFoto(rgba, b, h, farben, hellgrenze = 214) {          // weißer Grund wird durchsichtig (vom Rand her und in großen Löchern), der Rest bekommt die nächstliegende Farbe der Tafel
  const f = new Flaeche(b, h), art = new Uint8Array(b * h), licht = (i) => Math.min(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]) > hellgrenze;
  for (let s = 0; s < b * h; s++) { if (art[s] || !licht(s)) continue; const S = [s], G = []; art[s] = 1; let rand = false; while (S.length) { const i = S.pop(), x = i % b, y = Math.floor(i / b); G.push(i); if (!x || !y || x === b - 1 || y === h - 1) rand = true; for (const [n, ok] of [[i - 1, x > 0], [i + 1, x < b - 1], [i - b, y > 0], [i + b, y < h - 1]]) if (ok && !art[n] && licht(n)) { art[n] = 1; S.push(n); } } if (rand || G.length > 60) for (const i of G) art[i] = 2; }
  for (let i = 0; i < b * h; i++) if (art[i] !== 2) { let bester = 0, w = 1e9; for (const c of farben) { const q = RGB[c], d = (q[0] - rgba[i * 4]) ** 2 * .3 + (q[1] - rgba[i * 4 + 1]) ** 2 * .59 + (q[2] - rgba[i * 4 + 2]) ** 2 * .2; if (d < w) { w = d; bester = c; } } f.d[i] = bester; }
  return f;
}
