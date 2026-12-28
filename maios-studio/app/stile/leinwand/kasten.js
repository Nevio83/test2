// Malkasten: flache Formen, die von selbst Licht und Schatten bekommen. Damit sind die Bilder in bilder.js gezeichnet.
// Ein Stil kann ihn anders einstellen: Umriss, Schatten, Licht, Farben (farbe(f) tauscht jede Farbe).

import { TAU, clamp, lerp, E, wuerfel, mitA } from './film.js';
import { pinsel, Zug } from './form.js';

export const FARBEN = {
  tinte: '#1D2026', rot: '#C8452B', orange: '#E07A3A', gelb: '#F0B63F', gruen: '#5B9464', blau: '#2F6DA8', himmel: '#A9CFE2', wasser: '#5FA9CF', sand: '#EBD9B8', creme: '#FFF8EA', weiss: '#FFFFFF',
  holz: '#C08A56', holzd: '#8A5A33', stahl: '#AEB9C4', stahld: '#66727F', kupfer: '#C9743C', gold: '#E3AE3C', haut: '#EDBB96', hautd: '#CF946C', nacht: '#1A2540', rosa: '#EFA9A0', braun: '#6B4027', grau: '#D9D5CB', lila: '#7C64B8'
};
const pfade = new Map();
export const weg = (d) => { if (typeof d !== 'string') return d; if (!pfade.has(d)) pfade.set(d, new Path2D(d)); return pfade.get(d); };

export class Kasten {
  constructor(F, g = F.g, o = {}) { this.F = F; this.g = g; this.o = { schatten: .17, licht: .2, weite: 16, umriss: null, farbe: (f) => f, ...o }; }

  f(name) { return this.o.farbe(FARBEN[name] || name); }

  /** Fläche mit Licht oben links und Schatten unten rechts. o.flach lässt beides weg, o.weite verschiebt die Kante. */
  form(d, farbe, o = {}) {
    const { g } = this, p = weg(d), w = o.weite ?? this.o.weite;
    if (farbe) { g.fillStyle = this.f(farbe); g.fill(p, o.regel || 'nonzero'); }
    if (!o.flach && farbe) {
      g.save(); g.clip(p, o.regel || 'nonzero');
      const kante = (dx, dy, f) => { const q = new Path2D(); q.rect(-3000, -3000, 6000, 6000); q.addPath(p, new DOMMatrix([1, 0, 0, 1, dx, dy])); g.fillStyle = f; g.fill(q, 'evenodd'); };
      if (this.o.schatten) kante(-w, -w * .75, `rgba(30,14,40,${this.o.schatten})`);
      if (this.o.licht) kante(w * .5, w * .45, `rgba(255,255,255,${this.o.licht})`);
      g.restore();
    }
    const u = o.umriss === undefined ? this.o.umriss : o.umriss;
    if (u) { g.strokeStyle = this.f(u[0]); g.lineWidth = u[1]; g.lineJoin = g.lineCap = 'round'; g.stroke(p); }
    return this;
  }
  kreis(x, y, r, farbe, o) { const p = new Path2D(); p.arc(x, y, Math.max(.1, r), 0, TAU); return this.form(p, farbe, { weite: Math.min(this.o.weite, r * .3), ...o }); }
  oval(x, y, a, b, farbe, o = {}) { const p = new Path2D(); p.ellipse(x, y, Math.max(.1, a), Math.max(.1, b), o.dreh || 0, 0, TAU); return this.form(p, farbe, { weite: Math.min(this.o.weite, b * .35), ...o }); }
  kasten(x, y, b, h, r, farbe, o) { const p = new Path2D(); p.roundRect(x, y, b, h, r); return this.form(p, farbe, { weite: Math.min(this.o.weite, h * .3, b * .3), ...o }); }
  vieleck(l, farbe, o) { const p = new Path2D(); l.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return this.form(p, farbe, o); }
  /** Linie entlang eines Pfads oder einer Punktliste. o: strich [an, aus], a, bis (Anteil) */
  linie(d, farbe, lw = 8, o = {}) {
    const { g } = this; let p = d;
    if (Array.isArray(d)) { p = new Path2D(); d.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); } else p = weg(d);
    g.save(); g.strokeStyle = this.f(farbe); g.lineWidth = lw; g.lineCap = o.kappe || 'round'; g.lineJoin = 'round'; if (o.a !== undefined) g.globalAlpha *= o.a; if (o.strich) { g.setLineDash(o.strich); g.lineDashOffset = o.lauf || 0; } g.stroke(p); g.restore();
    return this;
  }
  /** Weicher Schatten auf dem Boden. */
  boden(x, y, a, b = a * .13, s = .2) { const { g } = this; g.save(); g.translate(x, y); g.scale(1, b / a); const v = g.createRadialGradient(0, 0, a * .2, 0, 0, a); v.addColorStop(0, `rgba(30,14,20,${s})`); v.addColorStop(1, 'rgba(30,14,20,0)'); g.fillStyle = v; g.beginPath(); g.arc(0, 0, a, 0, TAU); g.fill(); g.restore(); return this; }
  /** Leuchten. */
  schein(x, y, r, farbe, a = .6) { const { g } = this; g.save(); const v = g.createRadialGradient(x, y, 0, x, y, r), f = this.f(farbe); v.addColorStop(0, mitA(f, a)); v.addColorStop(1, mitA(f, 0)); g.fillStyle = v; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); return this; }
  /** Untergrund des ganzen Bilds: oben Farbe a, unten b, dazu ein Boden ab y. */
  grund(a, b = a, y = null, boden = null) { const { g } = this, v = g.createLinearGradient(0, 0, 0, 900); v.addColorStop(0, this.f(a)); v.addColorStop(1, this.f(b)); g.fillStyle = v; g.fillRect(-200, -200, 1300, 1300); if (boden) { g.fillStyle = this.f(boden); g.fillRect(-200, y, 1300, 1100); g.fillStyle = 'rgba(30,14,20,.06)'; g.fillRect(-200, y, 1300, 10); } return this; }
  /** In einem verschobenen, gedrehten, vergrößerten Feld malen. */
  bei(x, y, tu, { dreh = 0, mass = 1, mx = mass, my = mass, a = 1 } = {}) { const { g } = this; if (a <= 0 || Math.abs(mx) < .04 || Math.abs(my) < .04) return this; g.save(); g.globalAlpha *= a; g.translate(x, y); if (dreh) g.rotate(dreh); g.scale(mx, my); tu(this); g.restore(); return this; }
  in(d, tu) { const { g } = this; g.save(); g.clip(weg(d)); tu(this); g.restore(); return this; }
  wort(s, x, y, px, farbe = 'tinte', o = {}) { this.F.text(s, x, y, px, { an: 'm', g: 800, f: this.f(farbe), ziel: this.g === this.F.g ? undefined : this.g, ...o }); return this; }

  // ---------- Häufiges ----------

  wolke(x, y, r, farbe = 'weiss', a = 1, o = { flach: true }) { const { g } = this; g.save(); g.globalAlpha *= a; for (const [dx, dy, k] of [[-.8, .1, .62], [-.25, -.32, .8], [.45, -.15, .72], [.95, .15, .5], [0, .2, .75]]) this.kreis(x + dx * r, y + dy * r, k * r, farbe, o); g.restore(); return this; }
  /** Dampf: Wölkchen steigen von (x, y) auf. */
  dampf(x, y, u, { hoch = 300, n = 7, r = 34, breit = 40, farbe = 'weiss', a = .8 } = {}) { for (let i = 0; i < n; i++) { const p = ((u * .45 + i / n) % 1 + 1) % 1; this.kreis(x + Math.sin(i * 2.4 + p * 4) * breit * (.4 + p), y - p * hoch, r * (.45 + p), farbe, { flach: true, umriss: null, a }); } return this; }
  blase(x, y, r, a = 1) { const { g } = this; g.save(); g.globalAlpha *= a; g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = Math.max(2, r * .12); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - r * .35, y - r * .38, r * .18, 0, TAU); g.fill(); g.restore(); return this; }
  funke(x, y, r, farbe = 'gelb', dreh = 0, n = 4) { const l = []; for (let i = 0; i < n * 2; i++) { const w = dreh + i * Math.PI / n, q = i % 2 ? r * .32 : r; l.push([x + Math.sin(w) * q, y - Math.cos(w) * q]); } return this.vieleck(l, farbe, { flach: true, umriss: null }); }
  blitz(x, y, s, farbe = 'gelb', dreh = 0) { return this.bei(x, y, () => this.form('M12 -50L-26 8H-3L-12 50L26 -10H3Z', farbe, { weite: 5 }), { mass: s / 100, dreh }); }
  /** Wellen von einer Quelle aus. */
  funk(x, y, u, farbe = 'rot', { von = 0, bis = TAU, r = 60, n = 3, lw = 9, tempo = .9 } = {}) { const { g } = this; for (let i = 0; i < n; i++) { const p = ((u * tempo + i / n) % 1 + 1) % 1; g.save(); g.globalAlpha *= Math.sin(p * Math.PI); g.strokeStyle = this.f(farbe); g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r * (.6 + 2.4 * p), von, bis); g.stroke(); g.restore(); } return this; }
  pfeil(x0, y0, x1, y1, farbe = 'rot', lw = 16) { const w = Math.atan2(y1 - y0, x1 - x0), k = lw * 1.7; this.linie([[x0, y0], [x1 - Math.cos(w) * k, y1 - Math.sin(w) * k]], farbe, lw); return this.bei(x1, y1, () => this.vieleck([[0, 0], [-k * 1.7, -k], [-k * 1.7, k]], farbe, { flach: true, umriss: null }), { dreh: w }); }
  /** Zuckende Aufladung zwischen zwei Punkten. */
  strom(x0, y0, x1, y1, u, farbe = 'gelb', lw = 8, saat = 1) { const z = wuerfel(Math.floor(u * 14) + saat * 97), n = 9, l = []; for (let i = 0; i <= n; i++) { const p = i / n, s = Math.sin(p * Math.PI) * 34; l.push([lerp(x0, x1, p) + (z() - .5) * s, lerp(y0, y1, p) + (z() - .5) * s]); } return this.linie(l, farbe, lw); }
  /** Rad mit Speichen. */
  rad(x, y, r, u, { reifen = 'tinte', felge = 'holz', speichen = 10, dick = .16, nabe = 'stahld' } = {}) { const { g } = this; g.save(); g.lineWidth = r * dick; g.strokeStyle = this.f(reifen); g.beginPath(); g.arc(x, y, r * (1 - dick / 2), 0, TAU); g.stroke(); g.lineWidth = r * .07; g.strokeStyle = this.f(felge); g.beginPath(); g.arc(x, y, r * (.97 - dick), 0, TAU); g.stroke(); g.restore(); for (let i = 0; i < speichen; i++) { const w = u + i * TAU / speichen; this.linie([[x, y], [x + Math.cos(w) * r * (.96 - dick), y + Math.sin(w) * r * (.96 - dick)]], felge, r * .045); } return this.kreis(x, y, r * .13, nabe); }

  /**
   * Brustbild. o: haut, haar, frisur kurz|glatze|scheitel|locken|lang|peruecke|zopf|wirr, bart null|voll|lang|schnurr|kinn|backen, hut null|dreispitz|krone|helm|zylinder|polizei|schlapp, kleid Farbe, kragen null|fliege|tuch|spitze|kittel|krawatte|pelz, brille, alt (graue Brauen)
   * Mittelpunkt des Gesichts bei (0, 0), Kopfhöhe rund 260.
   */
  kopf(o = {}, u = 0) {
    const haut = o.haut || 'haut', haar = o.haar || 'braun', kleid = o.kleid || 'blau', blick = Math.sin(u * .9) * 6, zwinkern = (u % 3.1) > 2.95 ? .12 : 1, fr = o.frisur || 'kurz';
    if (fr === 'lang' || fr === 'peruecke') this.form(fr === 'peruecke' ? 'M-150 -60C-190 60 -200 190 -150 250C-80 270 80 270 150 250C200 190 190 60 150 -60C130 -170 -130 -170 -150 -60Z' : 'M-128 -40C-150 60 -150 130 -122 170L122 170C150 130 150 60 128 -40C110 -150 -110 -150 -128 -40Z', haar);
    this.form('M-250 420C-250 270 -170 215 -70 200L0 240L70 200C170 215 250 270 250 420Z', kleid);
    this.form('M-48 90H48V190Q0 250 -48 190Z', haut, { weite: 10 });
    const k = o.kragen;
    if (k === 'kittel') this.form('M-70 196L0 330L-60 420H-160L-150 220ZM70 196L0 330L60 420H160L150 220Z', 'weiss');
    if (k === 'krawatte' || k === 'fliege' || k === 'kittel') { this.form('M-62 186L0 262L-44 306L-92 214ZM62 186L0 262L44 306L92 214Z', 'weiss', { weite: 6 }); this.form(k === 'fliege' ? 'M0 262L-52 236V300L0 276L52 300V236Z' : 'M-15 262H15L26 420H-26Z', o.schlips || 'rot', { weite: 6 }); }
    if (k === 'tuch') this.form('M-66 178C-30 214 30 214 66 178L76 226C36 262 54 300 40 344C14 330 -14 330 -40 344C-54 300 -36 262 -76 226Z', 'weiss', { weite: 8 });
    if (k === 'spitze') this.form('M-150 214Q0 300 150 214L166 268L128 262L110 300L74 278L44 318L0 290L-44 318L-74 278L-110 300L-128 262L-166 268Z', 'weiss', { weite: 8 });
    if (k === 'pelz') this.form('M-210 262C-170 200 -80 196 -56 208C-20 250 20 250 56 208C80 196 170 200 210 262C190 320 110 300 60 290C20 310 -20 310 -60 290C-110 300 -190 320 -210 262Z', 'holzd');
    this.oval(-104, 14, 22, 32, haut).oval(104, 14, 22, 32, haut);
    this.form('M-104 -30C-108 -150 108 -150 104 -30C106 60 70 134 0 138C-70 134 -106 60 -104 -30Z', haut, { weite: 18 });
    if (o.bart === 'voll' || o.bart === 'lang') this.form(o.bart === 'lang' ? 'M-106 8C-112 120 -92 236 0 300C92 236 112 120 106 8C92 60 60 58 34 46C16 38 -16 38 -34 46C-60 58 -92 60 -106 8Z' : 'M-106 8C-108 100 -70 166 0 168C70 166 108 100 106 8C92 56 60 56 34 46C16 38 -16 38 -34 46C-60 56 -92 56 -106 8Z', o.bartfarbe || haar);
    if (o.bart === 'backen') this.form('M-108 -30C-116 60 -92 110 -56 122C-72 80 -80 30 -84 -30ZM108 -30C116 60 92 110 56 122C72 80 80 30 84 -30Z', o.bartfarbe || haar, { weite: 6 });
    if (o.bart === 'kinn') this.form('M-30 100C-26 150 -12 176 0 182C12 176 26 150 30 100C14 112 -14 112 -30 100Z', o.bartfarbe || haar, { weite: 6 });
    this.oval(-42 + blick, -2, 11, 13 * zwinkern, 'tinte', { flach: true, umriss: null }).oval(42 + blick, -2, 11, 13 * zwinkern, 'tinte', { flach: true, umriss: null });
    this.linie('M-64 -34Q-42 -48 -20 -36M64 -34Q42 -48 20 -36', o.bartfarbe || haar, 9);
    this.linie(`M${blick} 2Q${14 + blick} 34 ${-4 + blick} 40`, 'hautd', 7);
    if (o.brille) { this.linie('M-72 0a30 30 0 1 0 60 0a30 30 0 1 0 -60 0M12 0a30 30 0 1 0 60 0a30 30 0 1 0 -60 0M-12 -4Q0 -12 12 -4M-72 -4L-102 -10M72 -4L102 -10', 'stahld', 6); }
    if (o.zahn) { this.form('M-46 66Q0 78 46 66Q38 108 0 110Q-38 108 -46 66Z', 'tinte', { flach: true, umriss: null }); this.kasten(-32, 69, 18, 17, 4, 'weiss', { flach: true }).kasten(-11, 71, 19, 19, 4, 'blau', { flach: true }).kasten(11, 70, 18, 17, 4, 'weiss', { flach: true }); } else if (o.bart === 'schnurr' || o.bart === 'voll' || o.bart === 'lang') { this.form('M0 54C-20 44 -56 48 -80 78C-50 76 -18 82 0 66C18 82 50 76 80 78C56 48 20 44 0 54Z', o.bartfarbe || haar, { weite: 5 }); if (o.bart !== 'schnurr') this.linie('M-20 88Q0 98 20 88', 'rosa', 8); } else this.linie('M-34 78Q0 102 34 78', 'braun', 8);
    if (fr === 'kurz') this.form('M-110 -26C-120 -150 -30 -178 20 -160C90 -160 124 -100 110 -26C100 -70 70 -92 30 -96C-20 -90 -90 -96 -110 -26Z', haar);
    if (fr === 'scheitel') this.form('M-112 -10C-128 -150 -40 -170 -8 -158C70 -178 128 -110 112 -10C100 -64 60 -100 -8 -116C-50 -98 -96 -66 -112 -10Z', haar);
    if (fr === 'locken' || fr === 'wirr') for (const [x, y, r] of [[-104, -40, 34], [-92, -92, 40], [-48, -132, 44], [6, -146, 46], [58, -130, 42], [98, -88, 38], [108, -36, 32], ...(fr === 'wirr' ? [[-124, 10, 30], [124, 10, 30], [-20, -170, 34], [40, -172, 30]] : [])]) this.kreis(x, y, r, haar);
    if (fr === 'lang') this.form('M-124 30C-140 -140 -40 -172 0 -152C40 -172 140 -140 124 30C104 -40 80 -90 0 -108C-80 -90 -104 -40 -124 30Z', haar);
    if (fr === 'peruecke') { this.form('M-132 40C-150 -140 -50 -190 0 -168C50 -190 150 -140 132 40C108 -40 90 -98 0 -112C-90 -98 -108 -40 -132 40Z', haar); for (const s of [-1, 1]) for (const y of [70, 130, 190]) this.linie(`M${s * 126} ${y}q${s * 26} 20 0 40`, 'hautd', 6); }
    if (fr === 'zopf') { this.form('M-112 -6C-124 -140 -50 -172 0 -160C50 -172 124 -140 112 -6C120 20 96 26 92 6C84 -56 60 -98 0 -106C-60 -98 -84 -56 -92 6C-96 26 -120 20 -112 -6Z', haar); }
    if (o.hut === 'dreispitz') this.form('M-190 -96C-130 -80 -90 -86 0 -86C90 -86 130 -80 190 -96C170 -150 110 -190 0 -232C-110 -190 -170 -150 -190 -96Z', 'tinte').linie('M-184 -100C-120 -150 -60 -140 0 -100C60 -140 120 -150 184 -100', 'gold', 9);
    if (o.hut === 'krone') this.form('M-112 -92L-128 -214L-66 -158L0 -236L66 -158L128 -214L112 -92Q0 -66 -112 -92Z', 'gold').kreis(0, -128, 15, 'rot').kreis(-64, -122, 10, 'blau').kreis(64, -122, 10, 'blau');
    if (o.hut === 'helm') this.form('M-122 -38C-130 -170 -60 -214 0 -222C60 -214 130 -170 122 -38Q60 -66 0 -66Q-60 -66 -122 -38Z', 'stahl').form('M-13 -222H13V-6Q0 8 -13 -6Z', 'stahld', { weite: 5 });
    if (o.hut === 'polizei') this.form('M-104 -84C-112 -196 -60 -238 0 -242C60 -238 112 -196 104 -84Z', 'nacht').form('M-140 -70Q0 -112 140 -70Q0 -128 -140 -70Z', 'tinte', { weite: 5 }).kreis(0, -156, 24, 'gold');
    if (o.hut === 'schlapp') this.form('M-190 -78C-100 -104 -110 -190 -40 -202C0 -210 80 -206 106 -120C130 -96 170 -96 196 -84C110 -48 -110 -46 -190 -78Z', o.hutfarbe || 'braun');
    return this;
  }
}
