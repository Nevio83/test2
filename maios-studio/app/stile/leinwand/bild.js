// Aus dem echten Freisteller wird Zeichnung, Druck, Gravur, Glas oder Pixel. Grundlage ist immer das Foto, nichts wird dazuerfunden.

import { clamp, lerp, flaeche, gemalt, wuerfel, rgb, TAU, E } from './film.js';
import { Zug, runde, vereinfache } from './form.js';

/** Weichzeichnen eines Zahlenfelds. */
export function weichzeichnen(feld, b, h, sigma) {
  if (sigma < .3) return Float32Array.from(feld);
  const r = Math.ceil(sigma * 2.6), k = new Float32Array(2 * r + 1), um = new Float32Array(feld.length), aus = new Float32Array(feld.length);
  let s = 0;
  for (let i = -r; i <= r; i++) s += k[i + r] = Math.exp(-i * i / (2 * sigma * sigma));
  for (let i = 0; i < k.length; i++) k[i] /= s;
  for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) { let v = 0; for (let i = -r; i <= r; i++) v += k[i + r] * feld[y * b + Math.max(0, Math.min(b - 1, x + i))]; um[y * b + x] = v; }
  for (let y = 0; y < h; y++) { const z = y * b; for (let i = -r; i <= r; i++) { const q = Math.max(0, Math.min(h - 1, y + i)) * b, w = k[i + r]; for (let x = 0; x < b; x++) aus[z + x] += w * um[q + x]; } }
  return aus;
}

/** Höhenlinien eines Felds als geschlossene Punktfolgen, längste zuerst. */
export function hoehenlinien(feld, b, h, schwelle) {
  const v = (x, y) => (x < 0 || y < 0 || x >= b || y >= h ? -1 : feld[y * b + x]) - schwelle, nachbar = new Map(), punkt = new Map(), W2 = b + 2;
  const quer = (x, y) => { const id = 2 * ((y + 1) * W2 + x + 1); if (!punkt.has(id)) { const a = v(x, y), c = v(x + 1, y); punkt.set(id, [x + a / (a - c), y]); } return id; };
  const hoch = (x, y) => { const id = 2 * ((y + 1) * W2 + x + 1) + 1; if (!punkt.has(id)) { const a = v(x, y), c = v(x, y + 1); punkt.set(id, [x, y + a / (a - c)]); } return id; };
  const paar = (p, q) => { for (const [i, k] of [[p, q], [q, p]]) { const l = nachbar.get(i); if (l) l.push(k); else nachbar.set(i, [k]); } };
  for (let y = -1; y < h; y++) for (let x = -1; x < b; x++) {
    const a = v(x, y) > 0, c = v(x + 1, y) > 0, d = v(x + 1, y + 1) > 0, e = v(x, y + 1) > 0, art = a * 8 + c * 4 + d * 2 + e;
    if (art === 0 || art === 15) continue;
    const O = () => quer(x, y), R = () => hoch(x + 1, y), U = () => quer(x, y + 1), L = () => hoch(x, y);
    if (art === 1 || art === 14) paar(L(), U()); else if (art === 2 || art === 13) paar(U(), R()); else if (art === 3 || art === 12) paar(L(), R());
    else if (art === 4 || art === 11) paar(O(), R()); else if (art === 6 || art === 9) paar(O(), U()); else if (art === 7 || art === 8) paar(L(), O());
    else if (art === 5) { paar(L(), O()); paar(U(), R()); } else { paar(O(), R()); paar(L(), U()); }
  }
  const weg = new Set(), aus = [];
  for (const start of nachbar.keys()) {
    if (weg.has(start)) continue;
    const p = [];
    let k = start;
    while (k !== undefined && !weg.has(k)) { weg.add(k); p.push(punkt.get(k)); k = nachbar.get(k).find((n) => !weg.has(n)); }
    if (p.length > 8) aus.push(p);
  }
  return aus.sort((p, q) => q.length - p.length);
}

const flaecheninhalt = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const [a, b] = p[i], [c, d] = p[(i + 1) % p.length]; s += a * d - c * b; } return Math.abs(s / 2); };

export class Stoff {
  /** img = Freisteller, tiefe = Tiefenkarte oder null, kante = längste Seite, mit der gerechnet wird. */
  constructor(img, tiefe = null, kante = 760) {
    const s = kante / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height), b = this.b = Math.round((img.naturalWidth || img.width) * s), h = this.h = Math.round((img.naturalHeight || img.height) * s), n = b * h;
    this.img = img;
    const klein = gemalt(b, h, (g) => { g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, b, h); }), px = this.px = klein.getContext('2d').getImageData(0, 0, b, h).data;
    this.klein = klein;
    this.a = new Float32Array(n);
    this.l = new Float32Array(n);
    for (let i = 0; i < n; i++) { this.a[i] = px[i * 4 + 3] / 255; this.l[i] = (px[i * 4] * .299 + px[i * 4 + 1] * .587 + px[i * 4 + 2] * .114) / 255; }
    this.d = null;
    if (tiefe) {
      const t = gemalt(b, h, (g) => { g.imageSmoothingQuality = 'high'; g.drawImage(tiefe, 0, 0, b, h); }).getContext('2d').getImageData(0, 0, b, h).data, d = new Float32Array(n);
      for (let i = 0; i < n; i++) d[i] = t[i * 4] / 255;
      this.d = weichzeichnen(d, b, h, kante / 256);
    }
    this.merk = {};
  }

  static async aus(F, adresse, kante) { const [img, tiefe] = await Promise.all([F.bild(adresse), F.bild(adresse.replace('.webp', '-tiefe.webp')).catch(() => null)]); return new Stoff(img, tiefe, kante); }

  get form() { return this.b / this.h; }
  /** Größte Breite und Höhe, mit der das Produkt in einen Kasten passt. */
  einpassen(b, h) { const s = Math.min(b / this.b, h / this.h); return [this.b * s, this.h * s]; }

  /** Licht von links oben auf der Tiefenkarte, 0…1. */
  get licht() {
    if (this.merk.licht) return this.merk.licht;
    const { b, h, d } = this, aus = new Float32Array(b * h).fill(.6);
    if (d) for (let y = 1; y < h - 1; y++) for (let x = 1; x < b - 1; x++) { const i = y * b + x, nx = (d[i - 1] - d[i + 1]) * 55, ny = (d[i - b] - d[i + b]) * 55, k = 1 / Math.sqrt(nx * nx + ny * ny + 1); aus[i] = clamp(.5 + .5 * ((-.55 * -nx + -.62 * -ny) * k * .8 + k * .56 - .2)); }
    return this.merk.licht = aus;
  }

  /**
   * Tonwerte 0 (dunkel) … 1 (hell), so gespreizt, dass auch ein ganz weißes oder ganz schwarzes Produkt Zeichnung hat.
   * ausgleich mischt gleichmäßig verteilte Tonwerte dazu, relief die Beleuchtung aus der Tiefenkarte.
   */
  ton({ ausgleich = .45, relief = .3, weich = 0 } = {}) {
    const schluessel = `ton${ausgleich}/${relief}/${weich}`;
    if (this.merk[schluessel]) return this.merk[schluessel];
    const { b, h, a, l } = this, n = b * h, stufen = new Float32Array(257);
    let summe = 0;
    for (let i = 0; i < n; i++) if (a[i] > .6) { stufen[Math.round(l[i] * 255)]++; summe++; }
    const rang = new Float32Array(257);
    let lauf = 0, p2 = 0, p98 = 1, fertig = false;
    for (let k = 0; k < 256; k++) { const vor = lauf; lauf += stufen[k] / summe; if (vor < .02 && lauf >= .02) p2 = k / 255; if (!fertig && lauf >= .98) { p98 = k / 255; fertig = true; } rang[k] = (vor + lauf) / 2; }
    const licht = this.licht, breit = Math.max(.12, p98 - p2);
    let aus = new Float32Array(n);
    for (let i = 0; i < n; i++) { const v = clamp((l[i] - p2) / breit), w = lerp(v, rang[Math.round(l[i] * 255)], ausgleich); aus[i] = clamp(w * (1 - relief) + licht[i] * relief + (w - .5) * relief * .5); }
    if (weich) aus = weichzeichnen(aus, b, h, weich);
    return this.merk[schluessel] = aus;
  }

  /** Wert eines Felds an einer Stelle in Bruchteilen 0…1 der Bildmaße. */
  wert(feld, u, v) { const x = Math.max(0, Math.min(this.b - 1, Math.round(u * this.b))), y = Math.max(0, Math.min(this.h - 1, Math.round(v * this.h))); return feld[y * this.b + x]; }
  farbe(u, v) { const i = (Math.max(0, Math.min(this.h - 1, Math.round(v * this.h))) * this.b + Math.max(0, Math.min(this.b - 1, Math.round(u * this.b)))) * 4; return [this.px[i], this.px[i + 1], this.px[i + 2], this.px[i + 3]]; }

  /** Umrisse als Züge in Bruchteilen der Breite: Einheit ist die Bildbreite. Der größte zuerst, danach Löcher und Einzelteile. */
  umriss({ glatt = 1.6, klein = .0012 } = {}) {
    const k = `umriss${glatt}/${klein}`;
    return this.merk[k] ||= hoehenlinien(weichzeichnen(this.a, this.b, this.h, glatt), this.b, this.h, .5).filter((p) => flaecheninhalt(p) > klein * this.b * this.h)
      .map((p) => new Zug(runde(vereinfache(p, .7), 1, true).map(([x, y]) => [x / this.b, y / this.b]), true));
  }

  /** Umriss als Pfad der Breite b, zum Füllen (evenodd) oder Beschneiden. */
  umrissPfad(b, o) {
    const p = new Path2D();
    for (const z of this.umriss(o)) { z.p.forEach(([x, y], i) => (i ? p.lineTo(x * b, y * b) : p.moveTo(x * b, y * b))); p.closePath(); }
    return p;
  }

  /**
   * Kanten im Inneren als Züge (Canny): So wird aus dem Foto eine Strichzeichnung, die sich Linie für Linie zeichnen lässt.
   * sigma = wie grob, viel 0…1 = wie viele Kanten, min = kürzeste Linie in Punkten bei 760.
   */
  zuege({ sigma = 2, viel = .5, min = 26, rand = 5 } = {}) {
    const name = `zuege${sigma}/${viel}/${min}/${rand}`;
    if (this.merk[name]) return this.merk[name];
    const { b, h, px, a } = this, n = b * h, innen = weichzeichnen(a, b, h, rand * .8), staerke = new Float32Array(n), richtung = new Float32Array(n);
    for (let k = 0; k < 3; k++) {
      const f = new Float32Array(n);
      // Durchscheinendes auf Grau legen, sonst entstehen Kanten am Rand des Freistellers
      for (let i = 0; i < n; i++) f[i] = (px[i * 4 + k] / 255) * a[i] + .5 * (1 - a[i]);
      const w = weichzeichnen(f, b, h, sigma);
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < b - 1; x++) {
        const i = y * b + x, gx = w[i + 1] - w[i - 1] + .5 * (w[i - b + 1] - w[i - b - 1] + w[i + b + 1] - w[i + b - 1]), gy = w[i + b] - w[i - b] + .5 * (w[i + b - 1] - w[i - b - 1] + w[i + b + 1] - w[i - b + 1]), m = Math.hypot(gx, gy);
        if (m > staerke[i]) { staerke[i] = m; richtung[i] = Math.atan2(gy, gx); }
      }
    }
    const duenn = new Float32Array(n), werte = [];
    for (let y = 2; y < h - 2; y++) for (let x = 2; x < b - 2; x++) {
      const i = y * b + x, m = staerke[i];
      if (m < .006 || innen[i] < .985) continue;
      const w = Math.round(((richtung[i] + Math.PI) % Math.PI) / (Math.PI / 4)) % 4, o = w === 0 ? 1 : w === 1 ? b + 1 : w === 2 ? b : b - 1;
      if (m >= staerke[i - o] && m > staerke[i + o]) { duenn[i] = m; werte.push(m); }
    }
    werte.sort((p, q) => p - q);
    const hoch = Math.max(.02, werte[Math.floor(werte.length * (1 - viel * .55))] || 0), tief = hoch * .38, weg = new Uint8Array(n), aus = [];
    const um = [1, b + 1, b, b - 1, -1, -b - 1, -b, -b + 1];
    const folge = (i, r0) => {
      const p = [];
      let r = r0;
      for (;;) {
        let k = -1, best = -2;
        for (let q = 0; q < 8; q++) { const j = i + um[q]; if (weg[j] || duenn[j] < tief) continue; const w = q * Math.PI / 4, c = r === null ? 0 : Math.cos(w - r); if (c > best && c > -.3) { best = c; k = q; } }
        if (k < 0) return p;
        i += um[k];
        weg[i] = 1;
        for (const q of [k + 1, k + 7]) weg[i - um[k] + um[q % 8]] = Math.max(weg[i - um[k] + um[q % 8]], duenn[i - um[k] + um[q % 8]] < hoch ? 1 : 0);
        const w = k * Math.PI / 4;
        r = r === null ? w : r + Math.atan2(Math.sin(w - r), Math.cos(w - r)) * .45;
        p.push([i % b, Math.floor(i / b)]);
      }
    };
    const start = [];
    for (let i = 0; i < n; i++) if (duenn[i] >= hoch) start.push(i);
    start.sort((p, q) => duenn[q] - duenn[p]);
    for (const i of start) {
      if (weg[i]) continue;
      weg[i] = 1;
      const vor = folge(i, null), w = vor.length ? Math.atan2(vor[0][1] - Math.floor(i / b), vor[0][0] - i % b) + Math.PI : null, zurueck = folge(i, w), p = [...zurueck.reverse(), [i % b, Math.floor(i / b)], ...vor];
      if (p.length < min * Math.max(b, h) / 760) continue;
      let q = p;
      for (let k = 0; k < 3; k++) q = q.map((x, j) => (j && j < q.length - 1 ? [(q[j - 1][0] + 2 * x[0] + q[j + 1][0]) / 4, (q[j - 1][1] + 2 * x[1] + q[j + 1][1]) / 4] : x));
      const z = new Zug(runde(vereinfache(q, .55), 1).map(([x, y]) => [x / b, y / b]));
      z.staerke = p.reduce((s, [x, y]) => s + staerke[y * b + x], 0) / p.length;
      aus.push(z);
    }
    return this.merk[name] = aus.sort((p, q) => q.lang * (q.staerke + .05) - p.lang * (p.staerke + .05));
  }

  /** Umriss und Kanten zusammen auf eine Breite gebracht: { aussen, innen } als Züge in Punkten. */
  zeichnung(breite, o = {}) { const gross = (z) => z.lage(0, 0, breite); return { aussen: this.umriss(o.umriss).map(gross), innen: this.zuege(o).slice(0, o.hoechstens || 160).map(gross) }; }

  /** Tuschebild (XDoG): Schwarz mit Deckkraft, dazu passend der Umriss. */
  tusche(breite, { sigma = 1.1, scharf = 14, schwelle = .55, haerte = 14, farbe = '#17191C', ton = {} } = {}) {
    const { b, h, a } = this, t = this.ton(ton), f = new Float32Array(b * h);
    for (let i = 0; i < f.length; i++) f[i] = t[i] * a[i] + (1 - a[i]);
    const p = weichzeichnen(f, b, h, sigma), q = weichzeichnen(f, b, h, sigma * 1.6), [r, gr, bl] = rgb(farbe);
    const c = gemalt(b, h, (g) => { const d = g.createImageData(b, h); for (let i = 0; i < f.length; i++) { const u = (1 + scharf) * p[i] - scharf * q[i], v = u >= schwelle ? 0 : Math.tanh(haerte * (schwelle - u)); d.data.set([r, gr, bl, 255 * clamp(v) * a[i]], i * 4); } g.putImageData(d, 0, 0); });
    return gemalt(breite, breite * h / b, (g, B, H) => { g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, B, H); });
  }

  /** Flächen aus wenigen Farben, dunkel nach hell, mit glatten Kanten. grenzen liegen zwischen den Farben. */
  stufen(breite, farben, { grenzen, weich = 3, ton = {}, rand = null } = {}) {
    const { b, h, a } = this, t = weichzeichnen(this.ton(ton).map((v, i) => (a[i] > .5 ? v : .5)), b, h, weich), s = breite / b, gr = grenzen || farben.slice(1).map((_, i) => (i + 1) / farben.length), form = this.umrissPfad(breite);
    return gemalt(breite, h * s, (g) => {
      g.clip(form, 'evenodd');
      g.fillStyle = farben[0];
      g.fillRect(0, 0, breite, h * s);
      gr.forEach((w, i) => { g.fillStyle = farben[i + 1]; g.beginPath(); for (const p of hoehenlinien(t, b, h, w)) { if (flaecheninhalt(p) < 14) continue; const q = runde(vereinfache(p, .6), 1, true); q.forEach(([x, y], j) => (j ? g.lineTo((x + .5) * s, (y + .5) * s) : g.moveTo((x + .5) * s, (y + .5) * s))); g.closePath(); } g.fill('evenodd'); });
      if (rand) { g.strokeStyle = rand[0]; g.lineWidth = rand[1] * 2; g.lineJoin = 'round'; g.stroke(form); }
    });
  }

  /** Punktraster wie im Druck: große Punkte, wo es dunkel ist. */
  raster(breite, { zelle = 12, winkel = .4, farbe = '#17191C', voll = .74, ton = {}, von = 0, bis = 1, form = 'rund' } = {}) {
    const hoch = breite * this.h / this.b, t = this.ton({ weich: 2, ...ton }), c = Math.cos(winkel), s = Math.sin(winkel), r = Math.hypot(breite, hoch) / 2, n = Math.ceil(r / zelle);
    return gemalt(breite, hoch, (g) => {
      g.fillStyle = farbe;
      g.beginPath();
      for (let i = -n; i <= n; i++) for (let k = -n; k <= n; k++) {
        const x = breite / 2 + (i * c - k * s) * zelle, y = hoch / 2 + (i * s + k * c) * zelle;
        if (x < 0 || y < 0 || x > breite || y > hoch || this.wert(this.a, x / breite, y / hoch) < .5) continue;
        const v = clamp((1 - this.wert(t, x / breite, y / hoch) - von) / (bis - von)), m = Math.sqrt(v) * zelle * voll;
        if (m < zelle * .1) continue;
        if (form === 'rund') { g.moveTo(x + m, y); g.arc(x, y, m, 0, TAU); } else { g.moveTo(x, y - m * 1.2); g.lineTo(x + m * 1.2, y); g.lineTo(x, y + m * 1.2); g.lineTo(x - m * 1.2, y); }
      }
      g.fill();
    });
  }

  /** Gravur: Linien, die dem Körper folgen und im Schatten dicker werden. */
  gravur(breite, { abstand = 9, winkel = 0, farbe = '#17191C', welle = 60, dick = .92, duenn = .06, ton = {}, schritt = 4, kreuz = null } = {}) {
    const hoch = breite * this.h / this.b, t = this.ton({ weich: 1.6, ...ton }), d = this.d || this.licht;
    return gemalt(breite, hoch, (g) => {
      g.fillStyle = farbe;
      for (const [w, ab] of kreuz === null ? [[winkel, 0]] : [[winkel, 0], [winkel + kreuz, .52]]) {
        const c = Math.cos(w), s = Math.sin(w), r = Math.hypot(breite, hoch) / 2 + welle, n = Math.ceil(r / abstand);
        g.beginPath();
        for (let i = -n; i <= n; i++) {
          let l = [], u = [];
          const schluss = () => { if (l.length > 2) { l.forEach((p, k) => (k ? g.lineTo(...p) : g.moveTo(...p))); for (let k = u.length - 1; k >= 0; k--) g.lineTo(...u[k]); g.closePath(); } l = []; u = []; };
          for (let q = -r; q <= r; q += schritt) {
            const x0 = breite / 2 + q * c - i * abstand * s, y0 = hoch / 2 + q * s + i * abstand * c, hub = (this.wert(d, x0 / breite, y0 / hoch) - .5) * welle, x = x0 + s * hub, y = y0 - c * hub;
            if (x < 0 || y < 0 || x >= breite || y >= hoch || this.wert(this.a, x / breite, y / hoch) < .55) { schluss(); continue; }
            const v = clamp((1 - this.wert(t, x / breite, y / hoch) - ab) / (1 - ab)), m = (duenn + (dick - duenn) * v) * abstand / 2;
            if (ab && v < .05) { schluss(); continue; }
            l.push([x + s * m, y - c * m]); u.push([x - s * m, y + c * m]);
          }
          schluss();
        }
        g.fill();
      }
    });
  }

  /** Farbverlauf über die Tonwerte, z. B. fürs Wärmebild. verlauf = [[Stelle, Farbe], …]; feld gibt eigene Werte vor. */
  verlauf(breite, verlauf, { feld = this.ton({ weich: 2 }), deck = 1 } = {}) {
    const { b, h, a } = this, tafel = Array.from({ length: 256 }, (_, i) => { const v = i / 255; let k = verlauf.findIndex(([s]) => s >= v); if (k < 0) k = verlauf.length - 1; if (!k) return rgb(verlauf[0][1]); const [s0, f0] = verlauf[k - 1], [s1, f1] = verlauf[k], p = (v - s0) / (s1 - s0 || 1), x = rgb(f0), y = rgb(f1); return x.map((q, j) => lerp(q, y[j], p)); });
    const c = gemalt(b, h, (g) => { const d = g.createImageData(b, h); for (let i = 0; i < b * h; i++) d.data.set([...tafel[Math.round(clamp(feld[i]) * 255)], 255 * a[i] * deck], i * 4); g.putImageData(d, 0, 0); });
    return gemalt(breite, breite * h / b, (g, B, H) => { g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, B, H); });
  }

  /** Zeichenbild: Zeilen aus Buchstaben, dazu die Helligkeit jedes Zeichens. */
  buchstaben(spalten, { zeichen = ' .:-=+*#%@', seite = .55, ton = {} } = {}) {
    const zeilen = Math.round(spalten * this.h / this.b * seite), t = this.ton({ weich: 1, ...ton }), aus = [];
    for (let y = 0; y < zeilen; y++) { const z = []; for (let x = 0; x < spalten; x++) { const u = (x + .5) / spalten, v = (y + .5) / zeilen, a = this.wert(this.a, u, v), w = this.wert(t, u, v); z.push(a < .45 ? [' ', 0] : [zeichen[clamp(Math.round((.18 + .82 * w) * (zeichen.length - 1)), 1, zeichen.length - 1)], w]); } aus.push(z); }
    return aus;
  }

  /** Punktwolke: viele Punkte dort, wo Kanten und Licht sind. x, y in Bruchteilen der Breite, dazu Farbe und Helligkeit. */
  punkte(anzahl, { saat = 1, kante = .6 } = {}) {
    const { b, h, a, l } = this, z = wuerfel(saat), gewicht = new Float32Array(b * h), glatt = weichzeichnen(l, b, h, 1.2), aus = [];
    let hoechst = 1e-6;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < b - 1; x++) { const i = y * b + x; if (a[i] < .5) continue; const k = Math.hypot(glatt[i + 1] - glatt[i - 1], glatt[i + b] - glatt[i - b]) + Math.hypot(a[i + 1] - a[i - 1], a[i + b] - a[i - b]) * .6; gewicht[i] = k; hoechst = Math.max(hoechst, k); }
    const belegt = new Uint8Array(b * h), abstand = Math.max(1, Math.floor(Math.sqrt(b * h / anzahl) * .42));
    for (let versuch = 0; aus.length < anzahl && versuch < anzahl * 60; versuch++) {
      const x = 1 + z.ganz(b - 2), y = 1 + z.ganz(h - 2), i = y * b + x;
      if (a[i] < .5 || belegt[i] || z() > lerp(.12 + .4 * l[i], Math.min(1, gewicht[i] / hoechst * 5), kante)) continue;
      for (let q = -abstand; q <= abstand; q++) for (let p = -abstand; p <= abstand; p++) { const j = i + q * b + p; if (j >= 0 && j < belegt.length) belegt[j] = 1; }
      aus.push({ x: x / b, y: y / b, f: [this.px[i * 4], this.px[i * 4 + 1], this.px[i * 4 + 2]], l: l[i] });
    }
    return aus;
  }

  /** Pinselstriche von grob nach fein, die der Form folgen: [{ x, y, w, lang, breit, f }] in Punkten der Breite. */
  striche(breite, { saat = 1, lagen = [[.1, 260], [.055, 700], [.028, 1500]], streuung = 12 } = {}) {
    const { b, h, a, l } = this, z = wuerfel(saat), glatt = weichzeichnen(l, b, h, 5), s = breite / b, aus = [];
    lagen.forEach(([dick, anzahl], lage) => {
      const grob = this.farbfeld(dick * b * .35);
      for (let i = 0; i < anzahl * 3 && aus.length < 1e5; i++) {
        if (i >= anzahl * 3) break;
        const x = 2 + z.ganz(b - 4), y = 2 + z.ganz(h - 4), k = y * b + x;
        if (a[k] < .55) continue;
        const gx = glatt[k + 1] - glatt[k - 1] + (a[k + 1] - a[k - 1]) * .5, gy = glatt[k + b] - glatt[k - b] + (a[k + b] - a[k - b]) * .5, stark = Math.hypot(gx, gy);
        if (lage && z() > .25 + stark * 60) continue;
        const w = (stark > .0015 ? Math.atan2(gy, gx) + Math.PI / 2 : -.7) + z.glocke() * .28, o = k * 3, v = z.glocke() * streuung;
        aus.push({ x: x * s, y: y * s, w, breit: dick * breite * z.von(.75, 1.2), lang: dick * breite * z.von(2, 3.6), f: [grob[o] + v, grob[o + 1] + v, grob[o + 2] + v].map((c) => clamp(c, 0, 255)), lage });
      }
    });
    return aus;
  }

  /** Weichgezeichnete Farben (r, g, b hintereinander), am Rand ohne den Hintergrund. */
  farbfeld(sigma) {
    const { b, h, a, px } = this, n = b * h, w = weichzeichnen(a, b, h, sigma), aus = new Float32Array(n * 3);
    for (let k = 0; k < 3; k++) { const f = new Float32Array(n); for (let i = 0; i < n; i++) f[i] = px[i * 4 + k] * a[i]; const v = weichzeichnen(f, b, h, sigma); for (let i = 0; i < n; i++) aus[i * 3 + k] = v[i] / Math.max(.02, w[i]); }
    return aus;
  }

  /** Kleine Fassung aus wenigen Farben für Pixelspiele, mit dunklem Rand. */
  pixelbild(breite, farben, { rand = '#17191C', satt = 1.25, licht = 1.08 } = {}) {
    const hoch = Math.round(breite * this.h / this.b), tafel = farben.map(rgb);
    const c = gemalt(breite, hoch, (g) => { g.imageSmoothingQuality = 'high'; g.filter = `saturate(${satt}) brightness(${licht}) contrast(1.12)`; let q = this.klein; while (q.width > breite * 2) { const v = q; q = gemalt(v.width / 2, v.height / 2, (k, B, H) => { k.imageSmoothingQuality = 'high'; k.drawImage(v, 0, 0, B, H); }); } g.drawImage(q, 0, 0, breite, hoch); });
    const d = c.getContext('2d').getImageData(0, 0, breite, hoch), b = breite + 2, h = hoch + 2, aus = flaeche(b, h), g = aus.getContext('2d'), e = g.createImageData(b, h), da = new Uint8Array(b * h);
    for (let y = 0; y < hoch; y++) for (let x = 0; x < breite; x++) {
      const i = (y * breite + x) * 4, k = (y + 1) * b + x + 1;
      if (d.data[i + 3] < 128) continue;
      da[k] = 1;
      const muster = ((x + y) % 2 ? 1 : -1) * 5;
      let gut = null, best = 1e9;
      for (const f of tafel) { const r = d.data[i] + muster - f[0], q = d.data[i + 1] + muster - f[1], v = d.data[i + 2] + muster - f[2], m = r * r * .3 + q * q * .59 + v * v * .2; if (m < best) { best = m; gut = f; } }
      e.data.set([...gut, 255], k * 4);
    }
    if (rand) { const f = rgb(rand); for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) { const k = y * b + x; if (!da[k] && ((x && da[k - 1]) || (x < b - 1 && da[k + 1]) || (y && da[k - b]) || (y < h - 1 && da[k + b]))) e.data.set([...f, 255], k * 4); } }
    g.putImageData(e, 0, 0);
    return aus;
  }
}

/** Foto mit Papierrand, wie ausgeschnitten. */
export function ausschnitt(stoff, breite, rand = 12, farbe = '#fff', o = {}) {
  const hoch = breite * stoff.h / stoff.b;
  return gemalt(breite + rand * 2, hoch + rand * 2, (g) => {
    g.translate(rand, rand);
    const p = stoff.umrissPfad(breite, { glatt: 3 });
    g.lineJoin = 'round';
    g.strokeStyle = g.fillStyle = farbe;
    g.lineWidth = rand * 2;
    g.stroke(p); g.fill(p);
    if (o.filter) g.filter = o.filter;
    g.imageSmoothingQuality = 'high';
    g.drawImage(stoff.img, 0, 0, breite, hoch);
  });
}

/** Vieleck an der Mittelsenkrechten zwischen a und b beschneiden, es bleibt die Seite von a. */
function schneide(p, a, b) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, nx = b[0] - a[0], ny = b[1] - a[1], seite = (q) => (q[0] - mx) * nx + (q[1] - my) * ny, aus = [];
  for (let i = 0; i < p.length; i++) { const c = p[i], d = p[(i + 1) % p.length], s = seite(c), t = seite(d); if (s <= 0) aus.push(c); if ((s < 0) !== (t < 0)) { const k = s / (s - t); aus.push([c[0] + (d[0] - c[0]) * k, c[1] + (d[1] - c[1]) * k]); } }
  return aus;
}
/** Glasscherben: Voronoi-Zellen zu Punkten in einem Rechteck, jede als Vieleck. */
export function zellen(punkte, x, y, b, h) {
  return punkte.map((a, i) => {
    let p = [[x, y], [x + b, y], [x + b, y + h], [x, y + h]];
    const nah = punkte.map((q, k) => [k, (q[0] - a[0]) ** 2 + (q[1] - a[1]) ** 2]).filter(([k]) => k !== i).sort((q, r) => q[1] - r[1]).slice(0, 28);
    for (const [k] of nah) { p = schneide(p, a, punkte[k]); if (p.length < 3) break; }
    return p;
  });
}

// ---------- Untergründe ----------

/** Papier mit Fasern und leichten Flecken. */
export function papier(farbe = '#F3F1EA', { saat = 3, staerke = 1, b = 1080, h = 1920, fasern = 900 } = {}) {
  return gemalt(b, h, (g) => {
    const z = wuerfel(saat);
    g.fillStyle = farbe; g.fillRect(0, 0, b, h);
    for (let i = 0; i < 26; i++) { const x = z() * b, y = z() * h, r = z.von(160, 520), v = g.createRadialGradient(x, y, 0, x, y, r), hell = z() < .5; v.addColorStop(0, hell ? `rgba(255,255,255,${.1 * staerke})` : `rgba(80,60,30,${.045 * staerke})`); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    for (let i = 0; i < fasern; i++) { const x = z() * b, y = z() * h, w = z() * TAU, l = z.von(5, 26); g.strokeStyle = z() < .5 ? `rgba(70,54,30,${z.von(.03, .11) * staerke})` : `rgba(255,255,255,${z.von(.1, .35) * staerke})`; g.lineWidth = z.von(.6, 1.6); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(w) * l * .5 + z.glocke() * 4, y + Math.sin(w) * l * .5 + z.glocke() * 4, x + Math.cos(w) * l, y + Math.sin(w) * l); g.stroke(); }
    koernung(g, b, h, .05 * staerke, saat);
  });
}
/** Feines Korn über eine ganze Fläche. */
export function koernung(g, b, h, staerke = .06, saat = 1, kachel = 256) {
  const z = wuerfel(saat * 7 + 1), k = gemalt(kachel, kachel, (q) => { const d = q.createImageData(kachel, kachel); for (let i = 0; i < d.data.length; i += 4) { const v = z() < .5 ? 0 : 255; d.data.set([v, v, v, z() * 255 * staerke], i); } q.putImageData(d, 0, 0); });
  g.save(); g.fillStyle = g.createPattern(k, 'repeat'); g.fillRect(0, 0, b, h); g.restore();
}
/** Mehrere Kornbilder zum Durchwechseln, für Film und Kreide. */
export const kornfolge = (n, staerke, b = 540, h = 960) => Array.from({ length: n }, (_, i) => gemalt(b, h, (g) => koernung(g, b, h, staerke, i + 1, 199)));
/** Dunkler Rand. */
export function rand(g, staerke = .4, b = 1080, h = 1920, farbe = '0,0,0') { const v = g.createRadialGradient(b / 2, h / 2, h * .3, b / 2, h / 2, h * .62); v.addColorStop(0, `rgba(${farbe},0)`); v.addColorStop(1, `rgba(${farbe},${staerke})`); g.fillStyle = v; g.fillRect(0, 0, b, h); }
/** Überstrahlen: helle Stellen des fertigen Bildes leuchten in die Umgebung. Gibt eine Funktion zurück, die auf F.g wirkt. */
export function glut(F, { staerke = .55, teiler = 8, weich = 5, b = 1080, h = 1920, nur = '' } = {}) {
  const k = gemalt(b / teiler, h / teiler, () => {}), q = k.getContext('2d');
  return (a = staerke) => { q.globalCompositeOperation = 'copy'; q.filter = `${nur} blur(${weich}px)`; q.drawImage(F.c, 0, 0, k.width, k.height); const { g } = F; g.save(); g.resetTransform(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.imageSmoothingQuality = 'high'; g.drawImage(k, 0, 0, b, h); g.restore(); };
}
/** Leuchtpunkt als kleines Bild, zum schnellen Aufstempeln mit „lighter“. */
export const funke = (farbe, px = 64, kern = .16) => gemalt(px, px, (g) => { const m = px / 2, v = g.createRadialGradient(m, m, 0, m, m, m), c = rgb(farbe).join(','); v.addColorStop(0, '#fff'); v.addColorStop(kern, `rgba(${c},.95)`); v.addColorStop(kern * 2.2, `rgba(${c},.35)`); v.addColorStop(1, `rgba(${c},0)`); g.fillStyle = v; g.fillRect(0, 0, px, px); });
/** Bild mittig auf eine Stelle, Breite in Punkten. */
export function setze(g, bild, x, y, breite, { dreh = 0, a = 1, mass = 1, my = .5, mx = .5 } = {}) {
  if (a <= 0) return;
  const h = breite * (bild.naturalHeight || bild.height) / (bild.naturalWidth || bild.width);
  g.save(); g.globalAlpha *= a; g.translate(x, y); if (dreh) g.rotate(dreh); if (mass !== 1) g.scale(mass, mass); g.imageSmoothingQuality = 'high'; g.drawImage(bild, -breite * mx, -h * my, breite, h); g.restore();
}
export { E };
