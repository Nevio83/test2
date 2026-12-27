// Gerüst aller Leinwand-Stile: Zeit, Schrift, Text, Klänge, Kennzeichnung „Werbung“ und die Tafel am Ende.
// Ein Maler exportiert baue(F) und gibt eine Funktion zurück, die das Bild zur Zeit t malt. Alles hängt nur von t ab.

export const W = 1080, H = 1920;
/** Was TikTok mit eigenen Knöpfen und Texten verdeckt, liegt außerhalb dieser Fläche. */
export const FREI = { l: 56, r: 926, o: 196, u: 1532 };
export const MITTE = (FREI.l + FREI.r) / 2;
export const TAU = Math.PI * 2;

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, p) => a + (b - a) * p;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
/** Rampe mit weichem Ein- und Auslauf: 0 → 1 ab a, zurück auf 0 bis d. */
export const huegel = (t, a, b, c, d) => Math.min(E.sanft(seg(t, a, b)), 1 - E.sanft(seg(t, c, d)));
export const E = {
  sanft: (x) => x * x * (3 - 2 * x),
  aus: (x) => 1 - (1 - x) ** 3,
  ein: (x) => x ** 3,
  beide: (x) => (x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2),
  wucht: (x) => 1 - (1 - x) ** 5,
  feder: (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-6.5 * x) * Math.cos(9.5 * x) * (1 - x)),
  rueck: (x) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2,
  aufprall: (x) => { const n = 7.5625, d = 2.75; return x < 1 / d ? n * x * x : x < 2 / d ? n * (x -= 1.5 / d) * x + .75 : x < 2.5 / d ? n * (x -= 2.25 / d) * x + .9375 : n * (x -= 2.625 / d) * x + .984375; }
};

/** Zufall mit festem Startwert. */
export function wuerfel(saat = 1) {
  let s = (Math.imul(saat | 0, 2654435761) ^ 0x9e3779b9) >>> 0 || 1;
  const z = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  for (let i = 0; i < 5; i++) z();
  return Object.assign(z, { von: (a, b) => a + (b - a) * z(), aus: (l) => l[Math.floor(z() * l.length)], glocke: () => (z() + z() + z()) / 1.5 - 1, ganz: (n) => Math.floor(z() * n) });
}
/** Ruhiges Wackeln ohne Sprünge, -1 … 1. */
export const wanken = (t, saat = 0) => (Math.sin(t * 1.7 + saat * 12.9) + Math.sin(t * 2.9 + saat * 78.2) * .6 + Math.sin(t * .83 + saat * 37.7) * .8) / 2.4;

export function flaeche(b, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(b)); c.height = Math.max(1, Math.round(h)); return c; }
/** Neue Fläche, gleich bemalt. */
export const gemalt = (b, h, tu) => { const c = flaeche(b, h); tu(c.getContext('2d'), c.width, c.height); return c; };
export function rgb(hex) { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
export const mische = (a, b, p) => { const x = rgb(a), y = rgb(b); return `#${x.map((v, i) => Math.round(lerp(v, y[i], p)).toString(16).padStart(2, '0')).join('')}`; };
export const mitA = (hex, a) => `rgba(${rgb(hex).join(',')},${a})`;

export class Film {
  constructor(cfg, leinwand) {
    this.cfg = cfg;
    this.c = leinwand;
    this.g = leinwand.getContext('2d');
    this.z = cfg.z || {};
    this.dauer = cfg.dauer;
    this.schlag = cfg.schlag || .5;
    this.saat = cfg.saat || 1;
    this.ereignisse = [];
    this.tx = [];
    this.familie = 'Chivo';
  }

  async starte(baue) {
    const male = await baue(this);
    window.__dauer = this.dauer;
    window.__events = this.ereignisse.filter((e) => e.t >= 0 && e.t < this.dauer).sort((a, b) => a.t - b.t);
    const bild = (t) => { const g = this.g; g.resetTransform(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.shadowColor = 'transparent'; this.tx = []; male(t); };
    window.__frame = bild;
    window.__texte = (t) => { bild(t); return this.tx; };
    bild(Number(new URLSearchParams(location.search).get('t') || 0));
    window.__ready = true;
  }

  /** Klang zur Zeit t; die Namen stehen in kern/ton.js. */
  klang(t, typ, staerke = 1) { this.ereignisse.push({ t: Math.max(0, Number(t.toFixed(3))), typ, staerke }); }

  /** Schriften laden: F.schriften({ Comic: 'bangers-400', Text: ['comic-neue-700', 700] }), die erste ist die Hausschrift des Stils. */
  async schriften(liste) {
    await Promise.all(Object.entries(liste).map(async ([name, wahl]) => {
      const [datei, gewicht] = Array.isArray(wahl) ? wahl : [wahl, '400'], adresse = datei.startsWith('/') ? datei : `/studio/schriften/${datei}.woff2`;
      const s = new FontFace(name, `url("${adresse}")`, { weight: String(gewicht) });
      document.fonts.add(await s.load());
    }));
    this.familie = Object.keys(liste)[0];
  }

  async bild(adresse) {
    const b = new Image();
    b.src = encodeURI(adresse.startsWith('/') ? adresse : `/${adresse}`);
    try { await b.decode(); } catch { throw new Error(`Bild fehlt: ${adresse}`); }
    return b;
  }

  // ---------- Text ----------

  stelle(g, px, o = {}) {
    g.font = `${o.kursiv ? 'italic ' : ''}${o.g ?? 400} ${px}px "${o.s || this.familie}", Chivo, sans-serif`;
    g.letterSpacing = `${(o.lauf || 0) * px}px`;
    g.textBaseline = 'alphabetic';
  }

  breite(s, px, o = {}) { const g = this.g; g.save(); this.stelle(g, px, o); const b = g.measureText(s).width - (o.lauf || 0) * px; g.restore(); return b; }

  /** Größte Schrift bis px, mit der s in die Breite passt. */
  passend(s, px, breite, o = {}) { const b = Math.max(...[].concat(s).map((z) => this.breite(z, px, o))); return b <= breite ? px : Math.floor(px * breite / b * 10) / 10; }

  /** Umbrechen auf möglichst wenige, dafür gleichmäßig lange Zeilen. „|“ erzwingt einen Umbruch. */
  zeilen(s, px, breite, o = {}) {
    if (s.includes('|')) return s.split('|').flatMap((t) => this.zeilen(t.trim(), px, breite, o));
    const worte = s.split(' '), m = worte.map((w) => this.breite(w, px, o)), luecke = this.breite('a a', px, o) - this.breite('aa', px, o);
    const packe = (grenze) => { const z = [[]]; let b = 0; worte.forEach((w, i) => { const n = b ? b + luecke + m[i] : m[i]; if (n > grenze && z.at(-1).length) { z.push([w]); b = m[i]; } else { z.at(-1).push(w); b = n; } }); return z; };
    const wenig = packe(breite).length;
    let a = Math.max(...m), b = breite;
    if (packe(a).length <= wenig) b = a;
    for (let i = 0; i < 12 && b - a > 2; i++) { const c = (a + b) / 2; if (packe(c).length <= wenig) b = c; else a = c; }
    return packe(b).map((z) => z.join(' '));
  }

  /** Größter Satz, der in den Kasten passt: { zl, px }. Umbrüche (|) bleiben, zu lange Zeilen brechen um. o.zeile = Zeilenabstand */
  satz(s, px, breite, hoehe, o = {}) {
    for (let q = px; q > 24; q *= .96) { const zl = this.zeilen(s, q, breite, o); if (zl.length * q * (o.zeile || 1.05) <= hoehe && zl.every((k) => this.breite(k, q, o) <= breite)) return { zl, px: q }; }
    return { zl: this.zeilen(s, 24, breite, o), px: 24 };
  }

  /**
   * Eine Zeile Text; y ist die Grundlinie.
   * o: an l|m|r, s Familie, g Gewicht, f Farbe, a Deckkraft, k [Farbe, Breite] Kontur, sch [dx, dy, Farbe] harter Schatten, lauf, dreh, deko (nicht zum Lesen), ziel (andere Leinwand), melden (trotzdem prüfen)
   */
  text(s, x, y, px, o = {}) {
    const g = o.ziel || this.g, a = o.a ?? 1;
    const b = this.breite(s, px, o);
    if (a <= .003 || !s) return b;
    g.save();
    this.stelle(g, px, o);
    g.globalAlpha *= a;
    g.translate(x, y);
    if (o.dreh) g.rotate(o.dreh);
    if (o.mass) g.scale(o.mass, o.mass);
    const x0 = o.an === 'm' ? -b / 2 : o.an === 'r' ? -b : 0;
    g.lineJoin = 'round';
    if (o.sch) { g.fillStyle = o.sch[2]; g.fillText(s, x0 + o.sch[0], o.sch[1]); if (o.k) { g.strokeStyle = o.sch[2]; g.lineWidth = o.k[1]; g.strokeText(s, x0 + o.sch[0], o.sch[1]); } }
    if (o.k) { g.strokeStyle = o.k[0]; g.lineWidth = o.k[1]; g.strokeText(s, x0, 0); }
    if (o.f !== null) { g.fillStyle = o.f || '#17191C'; g.fillText(s, x0, 0); }
    if ((g === this.g || o.melden) && a > .5 && !o.deko) {
      const m = g.getTransform(), e = [[x0, -px * .74], [x0 + b, -px * .74], [x0, px * .04], [x0 + b, px * .04]].map(([p, q]) => [m.a * p + m.c * q + m.e, m.b * p + m.d * q + m.f]);
      this.tx.push({ s, x0: Math.min(...e.map((p) => p[0])), x1: Math.max(...e.map((p) => p[0])), y0: Math.min(...e.map((p) => p[1])), y1: Math.max(...e.map((p) => p[1])), px: px * Math.hypot(m.a, m.b) });
    }
    g.restore();
    return b;
  }

  /**
   * Mehrzeiliger Text mit Auftritt; y ist die Grundlinie der ersten Zeile. o.p 0…1 lässt ihn erscheinen:
   * o.art 'wort' (Wort für Wort, Vorgabe), 'tippen' (Zeichen für Zeichen), 'zeile'. o.wort(p) → { dx, dy, mass, dreh, a } gestaltet den Auftritt.
   * Rückgabe: Höhe des Blocks bis zur letzten Grundlinie.
   */
  absatz(s, x, y, px, breite, o = {}) {
    const zeilen = Array.isArray(s) ? s : this.zeilen(s, px, breite, o), hoehe = px * (o.zeile || 1.12), p = o.p ?? 1, art = o.art || 'wort';
    if (p <= 0) return (zeilen.length - 1) * hoehe;
    const auftritt = o.wort || ((q) => ({ dy: 26 * (1 - E.aus(q)), a: clamp(q * 1.6) }));
    const luecke = this.breite('a a', px, o) - this.breite('aa', px, o) + (o.lauf || 0) * px;
    const anzahl = art === 'zeile' ? zeilen.length : art === 'tippen' ? zeilen.join('').length : zeilen.reduce((n, z) => n + z.split(' ').length, 0);
    let nr = 0;
    zeilen.forEach((z, i) => {
      const b = this.breite(z, px, o), yy = y + i * hoehe;
      let xx = o.an === 'm' ? x - b / 2 : o.an === 'r' ? x - b : x;
      if (art === 'tippen') { const n = Math.floor(p * anzahl + 1e-6) - nr; nr += z.length; if (n > 0) this.text(z.slice(0, n), xx, yy, px, { ...o, an: 'l' }); return; }
      for (const w of art === 'zeile' ? [z] : z.split(' ')) {
        // Jedes Wort bekommt ein eigenes, überlappendes Stück der Zeit
        const q = clamp((p * (anzahl + 2) - nr++) / 3), bw = this.breite(w, px, o);
        if (q > 0) { const e = q >= 1 ? {} : auftritt(q), k = e.mass ?? 1; this.text(w, xx + (e.dx || 0) + bw * (1 - k) / 2, yy + (e.dy || 0) - px * .35 * (1 - k), px, { ...o, an: 'l', mass: k, dreh: e.dreh || 0, a: (e.a ?? 1) * (o.a ?? 1) }); }
        xx += bw + luecke;
      }
    });
    return (zeilen.length - 1) * hoehe;
  }

  // ---------- Feste Bestandteile jedes Videos ----------

  /** „Werbung“ und das Produktwort oben links, durchgehend. o: s, g, voll [Fläche, Schrift], leer [Fläche|null, Schrift, Rand|null], r Rundung, wort (statt des Produktworts), zeichne(g, x, y, b, h, voll) */
  kennung(o = {}) {
    const g = this.g, px = o.px || 28, h = o.h || 58, y = o.y || 200, stil = { s: o.s || 'Chivo', g: o.g ?? 700, lauf: o.lauf || 0 };
    let x = o.x || 50;
    const worte = ['Werbung', ...(o.wort === null ? [] : [o.wort || this.cfg.wort])];
    worte.forEach((w, i) => {
      const [fl, sch, rand] = i ? (o.leer || [null, '#17191C', '#17191C']) : (o.voll || ['#17191C', '#fff']), b = this.breite(w, px, stil) + (o.luft || 22) * 2;
      g.save();
      if (o.a !== undefined) g.globalAlpha = o.a;
      if (o.zeichne) o.zeichne(g, x, y, b, h, !i);
      else {
        g.beginPath(); g.roundRect(x, y, b, h, o.r ?? 4);
        if (fl) { g.fillStyle = fl; g.fill(); }
        if (rand) { g.lineWidth = o.linie || 4; g.strokeStyle = rand; g.beginPath(); g.roundRect(x + g.lineWidth / 2, y + g.lineWidth / 2, b - g.lineWidth, h - g.lineWidth, Math.max(0, (o.r ?? 4) - 2)); g.stroke(); }
      }
      this.text(w, x + b / 2, y + h / 2 + px * (o.hoch ?? .355), px, { ...stil, an: 'm', f: sch });
      g.restore();
      x += b + 12;
    });
  }

  /**
   * Tafel am Ende: Name, Preis, Knopf „Link im Profil“, Versand. Jede Zeile tritt einzeln auf.
   * o: ab, x, y, u (tiefste Grundlinie), b, an l|m, name { px, … }, preis { px, … }, knopf { px, f, bg, rand, r, zeichne }, versand { px, … }, auftritt(p) → { dx, dy, mass, a }, abstand
   */
  tafel(t, o) {
    const g = this.g, e = this.cfg.ende, an = o.an || 'l', x = o.x ?? (an === 'm' ? MITTE : FREI.l), b = o.b || FREI.r - FREI.l, takt = o.takt ?? .22;
    const auf = o.auftritt || ((p) => ({ dy: 40 * (1 - E.aus(p)), a: clamp(p * 2) }));
    let y = o.y;
    const rein = (i, tu) => { const p = seg(t, o.ab + i * takt, o.ab + i * takt + .42); if (p <= 0) return; const q = auf(p); g.save(); g.globalAlpha *= q.a ?? 1; const m = q.mass ?? 1; g.translate(x + (q.dx || 0), y + (q.dy || 0)); g.scale(m, m); g.translate(-x, -y); tu(); g.restore(); };
    const n = { px: 58, g: 700, zeile: 1.1, ...o.name }, zeilen = this.zeilen(e.name, n.px, b, n);
    if (zeilen.length > 2) { n.px *= .84; zeilen.splice(0, 9, ...this.zeilen(e.name, n.px, b, n)); }
    const pr = { px: 168, g: 800, ...o.preis }, mitPreis = e.preis ? pr.px * (o.preisAb || 1.02) : 0, k = { px: 50, g: 700, bg: '#B83A0B', f: '#fff', r: 4, h: 104, ...o.knopf }, v = { px: 38, g: 500, ...o.versand };
    // Zu lange Tafeln rücken nach oben, damit die letzte Zeile frei bleibt
    y = Math.min(y, (o.u ?? 1522) - ((zeilen.length - 1) * n.px * n.zeile + mitPreis + k.h + (o.knopfAb ?? 24) + v.px + (o.versandAb ?? 26)));
    rein(0, () => zeilen.forEach((z, i) => this.text(z, x, y + i * n.px * n.zeile, n.px, { ...n, an })));
    y += (zeilen.length - 1) * n.px * n.zeile + mitPreis;
    if (e.preis) rein(1, () => this.text(e.preis, x, y, pr.px, { ...pr, an }));
    const bb = this.breite(e.cta, k.px, k) + 2 * (k.luft || 44);
    y += k.h + (o.knopfAb ?? 24);
    rein(2, () => {
      const l = an === 'm' ? x - bb / 2 : x, puls = 1 + .025 * Math.max(0, Math.sin((t - o.ab - 1.2) * 5.2)) * (t > o.ab + 1.2 ? 1 : 0);
      g.translate(l + bb / 2, y - k.h / 2); g.scale(puls, puls); g.translate(-l - bb / 2, -y + k.h / 2);
      if (k.zeichne) k.zeichne(g, l, y - k.h, bb, k.h); else { if (k.bg) { g.fillStyle = k.bg; g.beginPath(); g.roundRect(l, y - k.h, bb, k.h, k.r); g.fill(); } if (k.rand) { g.strokeStyle = k.rand; g.lineWidth = k.linie || 5; g.stroke(); } }
      this.text(e.cta, l + bb / 2, y - k.h / 2 + k.px * .345, k.px, { ...k, an: 'm', k: k.kontur });
    });
    y += v.px + (o.versandAb ?? 26);
    rein(3, () => this.text(e.versand, x, y, this.passend(e.versand, v.px, b, v), { ...v, an }));
    return y;
  }
}
