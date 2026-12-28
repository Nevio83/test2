// Linien und Flächen: Züge mit bekannter Länge, die sich Stück für Stück zeichnen lassen, von Hand gewackelt, mit Pinseldruck oder schraffiert.

import { clamp, lerp, wuerfel, TAU } from './film.js';

/** Linienzug aus Punkten [[x, y], …] mit aufsummierter Länge. */
export class Zug {
  constructor(punkte, zu = false) {
    this.p = zu ? [...punkte, punkte[0]] : punkte;
    this.zu = zu;
    this.l = new Float32Array(this.p.length);
    for (let i = 1; i < this.p.length; i++) this.l[i] = this.l[i - 1] + Math.hypot(this.p[i][0] - this.p[i - 1][0], this.p[i][1] - this.p[i - 1][1]);
    this.lang = this.l[this.p.length - 1] || 0;
  }

  /** Punkt und Richtung nach der Strecke s. */
  bei(s) {
    const { p, l } = this;
    if (s <= 0) return [...p[0], this.winkel(0)];
    if (s >= this.lang) return [...p.at(-1), this.winkel(p.length - 2)];
    let a = 0, b = l.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (l[m] <= s) a = m; else b = m; }
    const q = (s - l[a]) / (l[b] - l[a] || 1);
    return [lerp(p[a][0], p[b][0], q), lerp(p[a][1], p[b][1], q), this.winkel(a)];
  }

  winkel(i) { const a = this.p[clamp(i, 0, this.p.length - 1)], b = this.p[clamp(i + 1, 0, this.p.length - 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); }

  /** Teilstück als Pfad an g anhängen. */
  pfad(g, von = 0, bis = this.lang) {
    if (bis <= von) return;
    const { p, l } = this, [x, y] = this.bei(von);
    g.moveTo(x, y);
    let i = 1;
    while (i < p.length && l[i] <= von) i++;
    for (; i < p.length && l[i] < bis; i++) g.lineTo(p[i][0], p[i][1]);
    const [ex, ey] = this.bei(bis);
    g.lineTo(ex, ey);
  }

  /** Dasselbe in gleichmäßigen Schritten. */
  fein(schritt = 6) { const n = Math.max(2, Math.ceil(this.lang / schritt)), q = []; for (let i = 0; i <= n; i++) { const [x, y] = this.bei(this.lang * i / n); q.push([x, y]); } return new Zug(q); }

  /** Von Hand gezogen: weich verschoben, jede Saat anders. */
  wackel(saat, staerke = 2, weite = 60) {
    const z = wuerfel(saat), a = z() * TAU, b = z() * TAU, c = z() * TAU, d = z() * TAU, f = this.fein(Math.max(3, weite / 9));
    return new Zug(f.p.map(([x, y], i) => { const s = f.l[i] / weite; return [x + staerke * (Math.sin(s * 2.1 + a) * .6 + Math.sin(s * 5.3 + b) * .4), y + staerke * (Math.sin(s * 1.9 + c) * .6 + Math.sin(s * 4.7 + d) * .4)]; }));
  }

  /** Verschieben, drehen, vergrößern. */
  lage(dx, dy, s = 1, w = 0) { const c = Math.cos(w) * s, q = Math.sin(w) * s; return new Zug(this.p.map(([x, y]) => [x * c - y * q + dx, x * q + y * c + dy])); }
}

/** SVG-Pfad in Züge zerlegen, je Teilpfad einer. */
export function zuege(d, schritt = 5) {
  const teile = d.match(/[Mm][^Mm]*/g) || [], s = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  const aus = [];
  let voll = '';
  for (const t of teile) {
    // Kleine m hängen vom Ende des vorigen Teils ab, deshalb immer den ganzen Anfang mitrechnen
    const vor = voll ? (s.setAttribute('d', voll), s.getTotalLength()) : 0;
    voll += t;
    s.setAttribute('d', voll);
    const lang = s.getTotalLength() - vor;
    if (lang < .01) continue;
    const n = Math.max(2, Math.ceil(lang / schritt)), p = [];
    for (let i = 0; i <= n; i++) { const q = s.getPointAtLength(vor + Math.max(.001, lang * i / n)); p.push([q.x, q.y]); }
    aus.push(new Zug(p));
  }
  return aus;
}

/** Punkte ausdünnen (Douglas-Peucker). */
export function vereinfache(p, eps = 1) {
  if (p.length < 3) return p;
  const bleibt = new Uint8Array(p.length), stapel = [[0, p.length - 1]];
  bleibt[0] = bleibt[p.length - 1] = 1;
  while (stapel.length) {
    const [a, b] = stapel.pop(), [x0, y0] = p[a], dx = p[b][0] - x0, dy = p[b][1] - y0, n = Math.hypot(dx, dy) || 1;
    let weit = eps, k = -1;
    for (let i = a + 1; i < b; i++) { const d = n < 1e-6 ? Math.hypot(p[i][0] - x0, p[i][1] - y0) : Math.abs((p[i][0] - x0) * dy - (p[i][1] - y0) * dx) / n; if (d > weit) { weit = d; k = i; } }
    if (k > 0) { bleibt[k] = 1; stapel.push([a, k], [k, b]); }
  }
  return p.filter((_, i) => bleibt[i]);
}
/** Ecken runden (Chaikin). */
export function runde(p, mal = 1, zu = false) {
  for (let k = 0; k < mal; k++) {
    const q = zu ? [] : [p[0]];
    for (let i = 0; i < p.length - (zu ? 0 : 1); i++) { const a = p[i], b = p[(i + 1) % p.length]; q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); }
    if (!zu) q.push(p.at(-1));
    p = q;
  }
  return p;
}

/** Mehrere Züge nacheinander oder mit mehreren Stiften zugleich zeichnen. p 0…1, stifte = wie viele gleichzeitig. */
export function zeichne(g, liste, p = 1, stifte = 1) {
  g.beginPath();
  if (p >= 1) { for (const z of liste) z.pfad(g); g.stroke(); return; }
  const gesamt = liste.reduce((s, z) => s + z.lang, 0), stueck = gesamt / stifte;
  let vor = 0;
  for (const z of liste) {
    // Jeder Stift beginnt an seinem Abschnitt der Gesamtlänge
    const a = vor, b = vor + z.lang;
    vor = b;
    for (let k = Math.floor(a / stueck); k <= Math.floor((b - 1e-6) / stueck) && k < stifte; k++) { const von = Math.max(a, k * stueck), bis = Math.min(b, k * stueck + stueck * p, (k + 1) * stueck); if (bis > von) z.pfad(g, von - a, bis - a); }
  }
  g.stroke();
}

/** Strich mit wechselnder Breite als gefüllte Form. breite(q, s) bekommt den Anteil 0…1 und die Strecke. */
export function pinsel(g, zug, breite, bis = 1, schritt = 7) {
  const lang = zug.lang * bis;
  if (lang < 1) return;
  const n = Math.max(2, Math.ceil(lang / schritt)), l = [], r = [];
  for (let i = 0; i <= n; i++) {
    const s = lang * i / n, [x, y] = zug.bei(s), [ax, ay] = zug.bei(s - schritt), [bx, by] = zug.bei(s + schritt), w = Math.atan2(by - ay, bx - ax), b = (typeof breite === 'number' ? breite : breite(s / zug.lang, s)) / 2;
    l.push([x - Math.sin(w) * b, y + Math.cos(w) * b]);
    r.push([x + Math.sin(w) * b, y - Math.cos(w) * b]);
  }
  g.beginPath();
  l.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  for (let i = r.length - 1; i >= 0; i--) g.lineTo(r[i][0], r[i][1]);
  g.closePath();
  g.fill();
}
/** Druckverlauf einer Feder: spitz hinein, spitz heraus. */
export const feder = (dick, anlauf = .18, auslauf = .3) => (q) => dick * Math.min(1, q / anlauf + .12, (1 - q) / auslauf + .08);

/** Parallele Linien über ein Rechteck, für Schraffuren unter g.clip(). wackeln macht sie handgezogen. */
export function linien(g, x, y, b, h, winkel, abstand, { wackeln = 0, saat = 1, p = 1 } = {}) {
  const cx = x + b / 2, cy = y + h / 2, r = Math.hypot(b, h) / 2, c = Math.cos(winkel), s = Math.sin(winkel), z = wuerfel(saat), n = Math.ceil(2 * r / abstand);
  g.beginPath();
  for (let i = 0; i < n * p; i++) {
    const d = -r + i * abstand + z.glocke() * wackeln, q = i > n * p - 1 ? n * p - i : 1, e = z.glocke() * wackeln;
    g.moveTo(cx - s * d - c * r, cy + c * d - s * r);
    g.lineTo(cx - s * (d + e) + c * r * (2 * q - 1), cy + c * (d + e) + s * r * (2 * q - 1));
  }
  g.stroke();
}

/** Zackige Form (Knall, Stern): n Zacken zwischen den Halbmessern a und b. */
export function zacken(g, x, y, a, b, n, { saat = 0, dreh = 0, hoch = 1 } = {}) {
  const z = saat ? wuerfel(saat) : null;
  g.beginPath();
  for (let i = 0; i < n * 2; i++) { const w = dreh + i * Math.PI / n, r = (i % 2 ? a : b) * (z ? z.von(.82, 1.12) : 1); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(w) * r, y + Math.sin(w) * r * hoch); }
  g.closePath();
}
/** Strahlen um einen Punkt als eine Form. */
export function strahlen(g, x, y, r, n, dreh = 0, anteil = .5) {
  g.beginPath();
  for (let i = 0; i < n; i++) { const a = dreh + i * TAU / n, b = a + TAU / n * anteil; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); g.closePath(); }
}
/** Weiche geschlossene Kurve durch Punkte. */
export function weich(g, p, zu = true) {
  const n = p.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  if (zu) { const [x, y] = m(p[n - 1], p[0]); g.moveTo(x, y); for (let i = 0; i < n; i++) { const [a, b] = m(p[i], p[(i + 1) % n]); g.quadraticCurveTo(p[i][0], p[i][1], a, b); } g.closePath(); return; }
  g.moveTo(...p[0]);
  for (let i = 1; i < n - 1; i++) { const [a, b] = i === n - 2 ? p[n - 1] : m(p[i], p[i + 1]); g.quadraticCurveTo(p[i][0], p[i][1], a, b); }
  if (n === 2) g.lineTo(...p[1]);
}
/** Papierkante: gerader Weg mit kleinen Rissen, als Punkte. */
export function riss(x0, y0, x1, y1, saat, staerke = 6, schritt = 9) {
  const z = wuerfel(saat), n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / schritt)), w = Math.atan2(y1 - y0, x1 - x0), p = [];
  let v = 0;
  for (let i = 0; i <= n; i++) { v = v * .6 + z.glocke() * staerke; p.push([lerp(x0, x1, i / n) - Math.sin(w) * v, lerp(y0, y1, i / n) + Math.cos(w) * v]); }
  return p;
}
export const vieleck = (g, p) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
