// Kleine Welt von schräg oben: Klötze, Häuser, Bäume, Lieferwagen, Leute. x läuft nach rechts unten, y nach links unten, z nach oben.

import { TAU, rgb, wuerfel } from './film.js';

const C = Math.cos(Math.PI / 6), S = .5;
const ton = (f, k) => { const c = (f[0] === '#' ? rgb(f) : f.match(/\d+/g).slice(0, 3).map(Number)).map((v) => Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k)); return `rgb(${c.join(',')})`; };

export class Iso {
  /** (x, y) = Bildpunkt des Ursprungs, s = Punkte je Einheit. */
  constructor(g, { x = 540, y = 900, s = 40 } = {}) { this.g = g; this.x = x; this.y = y; this.s = s; }
  p(x, y, z = 0) { return [this.x + (x - y) * C * this.s, this.y + (x + y) * S * this.s - z * this.s]; }
  vieleck(l, f, rand) { const { g } = this; g.beginPath(); l.forEach((q, i) => { const [a, b] = this.p(...q); if (i) g.lineTo(a, b); else g.moveTo(a, b); }); g.closePath(); if (f) { g.fillStyle = f; g.fill(); } if (rand) { g.strokeStyle = rand[0]; g.lineWidth = rand[1]; g.lineJoin = 'round'; g.stroke(); } return this; }
  boden(x, y, b, t, f, z = 0, rand) { return this.vieleck([[x, y, z], [x + b, y, z], [x + b, y + t, z], [x, y + t, z]], f, rand); }
  /** Klotz: oben hell, links die Farbe, rechts dunkler. o: oben, links, rechts eigene Farben */
  klotz(x, y, z, b, t, h, f, o = {}) {
    this.vieleck([[x, y + t, z], [x + b, y + t, z], [x + b, y + t, z + h], [x, y + t, z + h]], o.links || f);
    this.vieleck([[x + b, y, z], [x + b, y + t, z], [x + b, y + t, z + h], [x + b, y, z + h]], o.rechts || ton(f, .8));
    return this.vieleck([[x, y, z + h], [x + b, y, z + h], [x + b, y + t, z + h], [x, y + t, z + h]], o.oben || ton(f, 1.28));
  }
  /** Fläche auf der linken Wand (y fest) oder rechten Wand (x fest). */
  links(x, y, z, b, h, f) { return this.vieleck([[x, y, z], [x + b, y, z], [x + b, y, z + h], [x, y, z + h]], f); }
  rechts(x, y, z, t, h, f) { return this.vieleck([[x, y, z], [x, y + t, z], [x, y + t, z + h], [x, y, z + h]], f); }
  schatten(x, y, b, t, a = .16) { return this.boden(x, y, b, t, `rgba(30,40,60,${a})`); }
  /** Walmdach über einem Grundriss. */
  dach(x, y, z, b, t, h, f, u = .25) {
    const a = [x - u, y - u, z], c = [x + b + u, y - u, z], d = [x + b + u, y + t + u, z], e = [x - u, y + t + u, z], laengs = b >= t, m = Math.min(b, t) / 2, o1 = laengs ? [x + m * .7, y + t / 2, z + h] : [x + b / 2, y + m * .7, z + h], o2 = laengs ? [x + b - m * .7, y + t / 2, z + h] : [x + b / 2, y + t - m * .7, z + h];
    this.vieleck(laengs ? [a, c, o2, o1] : [a, c, o1], ton(f, 1.16)); this.vieleck(laengs ? [a, e, o1] : [a, e, o2, o1], ton(f, 1.05));
    this.vieleck(laengs ? [c, d, o2] : [c, d, o2, o1], ton(f, .74)); return this.vieleck(laengs ? [e, d, o2, o1] : [e, d, o2], f);
  }
  fensterreihe(x, y, z, b, t, h, f, etagen = 2, n = 3, saat = 1) { const w = wuerfel(saat); for (let e = 0; e < etagen; e++) for (let i = 0; i < n; i++) { const q = z + .35 + e * h / etagen, hh = h / etagen * .5, an = w() < .25 ? '#FFE08A' : f; this.links(x + b * (i + .25) / n, y + t, q, b / n * .5, hh, an); this.rechts(x + b, y + t * (i + .25) / n, q, t / n * .5, hh, an === f ? ton(f, .82) : '#F0C766'); } return this; }
  haus(x, y, b, t, h, wand, dach, { fenster = '#5E88A8', etagen = 2, n = 3, saat = 1, tuer = null } = {}) { this.schatten(x + .3, y + .3, b + .7, t + .5); this.klotz(x, y, 0, b, t, h, wand); this.fensterreihe(x, y, 0, b, t, h, fenster, etagen, n, saat); if (tuer) this.links(x + b * .4, y + t, 0, b * .2, h / etagen * .72, tuer); return this.dach(x, y, h, b, t, Math.min(b, t) * .42, dach); }
  baum(x, y, h = 1.5, f = '#4F9A62', nadel = false) { const { g, s } = this, [a, b] = this.p(x, y); g.fillStyle = 'rgba(30,40,60,.16)'; g.beginPath(); g.ellipse(a + .1 * s, b, .5 * s, .26 * s, 0, 0, TAU); g.fill(); g.fillStyle = '#7A5536'; g.fillRect(a - .07 * s, b - .5 * s, .14 * s, .5 * s); if (nadel) for (let i = 0; i < 3; i++) { g.fillStyle = ton(f, .9 + i * .12); g.beginPath(); const y0 = b - (.35 + i * .42) * s * h / 1.5, w = (.52 - i * .12) * s; g.moveTo(a - w, y0); g.lineTo(a + w, y0); g.lineTo(a, y0 - .8 * s * h / 1.5); g.fill(); } else { g.fillStyle = f; g.beginPath(); g.ellipse(a, b - h * .62 * s, .46 * s, .56 * s * h / 1.5, 0, 0, TAU); g.fill(); g.fillStyle = ton(f, 1.2); g.beginPath(); g.ellipse(a - .12 * s, b - h * .74 * s, .26 * s, .32 * s * h / 1.5, 0, 0, TAU); g.fill(); } return this; }
  /** Lieferwagen, fährt entlang x (richtung 1) oder y (richtung 2). */
  wagen(x, y, f = '#F4F1EA', streifen = '#D9512C', quer = false) {
    const [b, t] = quer ? [1.1, 2.5] : [2.5, 1.1], r = (px, py) => { const [a, c] = this.p(px, py, .22), { g, s } = this; g.fillStyle = '#23262C'; g.beginPath(); g.ellipse(a, c, .2 * s, .24 * s, quer ? .5 : -.5, 0, TAU); g.fill(); g.fillStyle = '#B9C0C7'; g.beginPath(); g.ellipse(a, c, .09 * s, .11 * s, 0, 0, TAU); g.fill(); };
    this.schatten(x + .1, y + .1, b + .2, t + .2, .2);
    if (quer) { this.klotz(x, y, .22, b, 1.75, 1.35, f); this.klotz(x, y + 1.75, .22, b, .75, .92, f); this.rechts(x + b, y + 1.9, .72, .5, .34, '#4A6C86'); this.links(x + .14, y + t, .66, b - .28, .38, '#5E88A8'); this.rechts(x + b, y + .1, .78, 1.55, .26, streifen); r(x + b, y + .5); r(x + b, y + 2); }
    else { this.klotz(x, y, .22, 1.75, t, 1.35, f); this.klotz(x + 1.75, y, .22, .75, t, .92, f); this.links(x + 1.9, y + t, .72, .5, .34, '#5E88A8'); this.rechts(x + b, y + .14, .66, t - .28, .38, '#4A6C86'); this.links(x + .1, y + t, .78, 1.55, .26, streifen); r(x + .5, y + t); r(x + 2, y + t); }
    return this;
  }
  paket(x, y, z = 0, k = .6, f = '#C99663') { this.klotz(x, y, z, k, k, k * .75, f); this.links(x + k * .42, y + k, z, k * .16, k * .75, '#E8D2A8'); return this.boden(x + k * .42, y, k * .16, k, '#F0DDB8', z + k * .75); }
  /** Kleiner Mensch, h Einheiten hoch. arm 0 hängt, 1 oben. */
  leute(x, y, z = 0, { h = 1, hemd = '#D9512C', hose = '#2F3A56', haut = '#EDBB96', haar = '#4A3122', arm = 0, u = 0, sitzt = false } = {}) {
    const { g, s } = this, [a, b] = this.p(x, y, z), k = h * s, w = Math.sin(u * TAU) * .07 * k, o = sitzt ? .2 * k : 0; g.fillStyle = 'rgba(30,40,60,.18)'; g.beginPath(); g.ellipse(a, b, .2 * k, .1 * k, 0, 0, TAU); g.fill(); g.lineCap = 'round';
    g.strokeStyle = hose; g.lineWidth = .13 * k; g.beginPath(); if (sitzt) { g.moveTo(a - .05 * k, b - .2 * k); g.lineTo(a + .14 * k, b - .12 * k); g.lineTo(a + .14 * k, b); } else { g.moveTo(a - .05 * k, b - .4 * k); g.lineTo(a - .06 * k + w, b - .03 * k); g.moveTo(a + .05 * k, b - .4 * k); g.lineTo(a + .06 * k - w, b - .03 * k); } g.stroke();
    g.fillStyle = hemd; g.beginPath(); g.roundRect(a - .14 * k, b - .74 * k + o, .28 * k, .4 * k, .1 * k); g.fill(); g.strokeStyle = ton(hemd, .86); g.lineWidth = .085 * k; g.beginPath(); for (const q of [-1, 1]) { g.moveTo(a + q * .14 * k, b - .67 * k + o); g.lineTo(a + q * (.2 + .06 * arm) * k, b - (.42 + .5 * arm) * k + o - q * w * .5); } g.stroke();
    g.fillStyle = haut; g.beginPath(); g.arc(a, b - .86 * k + o, .115 * k, 0, TAU); g.fill(); g.fillStyle = haar; g.beginPath(); g.arc(a, b - .88 * k + o, .12 * k, Math.PI * .98, TAU * 1.01); g.fill(); return this;
  }
}
export { ton };
