// Pixel-Spiel: ein kleines Rollenspiel in sechs Bildern, am Ende das echte Produkt auf Papier.
// Gerechnet wird auf 180 × 320 Punkten (Marketing/cgi/spot/lib/pixel), jeder Punkt erscheint 6 × 6 groß.
import { B, H, GROB, F as C, LEER, LUT, RGB, EIGEN, Flaeche, Licht, einfaerben, eng, mix, anteil, weich, auslauf, punkt, zufall, schrift, breite, fenster, pille, reihe } from '/Marketing/cgi/spot/lib/pixel/pixel.js';
import { Spiel } from '/Marketing/cgi/spot/lib/pixel/szenen.js';
import { setzeFigur } from '/Marketing/cgi/spot/lib/pixel/figur.js';
import { bueste, faust } from '/Marketing/cgi/spot/lib/pixel/gross.js';
import { ORTE, BODEN, DECKE, funk } from '/studio/leinwand/pixelwelt.js';
import { GEGNER, REQUISIT } from '/studio/leinwand/pixelgegner.js';
import { flaeche, gemalt, E } from '/studio/leinwand/film.js';

const T = C.sTinte, ORANGE = C.sOrange, PET = reihe('petrol', 0, 5), takt = (t, je) => Math.floor(t * je);
const HELL = (r) => (r < 2 ? C.sCreme : r < 4 ? C.sGelb : r < 6 ? C.sOrange3 : C.sOrange2), MATT = (r) => (r < 2 ? C.sWeiss : r < 5 ? C.sMond : C.sGrau2);

/** Foto als Pixelbild: nächstliegende Farben der festen Tafel, höchstens 14, außen eine Tintenlinie. */
function ausProdukt(img, gross, hoch = gross) {
  const k = Math.min(gross / img.width, hoch / img.height), b = Math.round(img.width * k), h = Math.round(img.height * k), c = flaeche(b, h), g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, b, h);
  const d = g.getImageData(0, 0, b, h).data, f = new Flaeche(b + 2, h + 2), nah = (i, liste) => { let r = d[i], v = d[i + 1], w = d[i + 2]; const m = (r + v + w) / 3; r = m + (r - m) * 1.18; v = m + (v - m) * 1.18; w = m + (w - m) * 1.18; let gut = liste[0], best = 1e9; for (const n of liste) { const q = RGB[n], e = (q[0] - r) ** 2 * .3 + (q[1] - v) ** 2 * .59 + (q[2] - w) ** 2 * .2; if (e < best) { best = e; gut = n; } } return gut; };
  const alle = Array.from({ length: EIGEN }, (_, i) => i).filter((n) => n !== C.schatten && !(n >= C.himmel0 && n <= C.mond2)), zahl = new Map();
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { const n = nah(i, alle); zahl.set(n, (zahl.get(n) || 0) + 1); }
  const wahl = [...zahl].sort((a, q) => q[1] - a[1]).slice(0, 14).map((e) => e[0]);
  for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) { const i = (y * b + x) * 4; if (d[i + 3] > 128) f.d[(y + 1) * f.b + x + 1] = nah(i, wahl); }
  return f.umriss(C.sTinte);
}

class Abenteuer extends Spiel {
  constructor(cfg, bild, klein) {
    super({ zeiten: cfg.z, saetze: { erhaelt: 'Du erhältst:', lampe: `${cfg.wort}!` } }, bild);
    this.cfg = cfg; this.klein = klein; this.ort = ORTE[cfg.ort]; this.vorher = this.ort.bild(false); this.nachher = this.ort.bild(true); this.nahbild = this.nah();
  }

  bild(t) {
    const z = this.z, { w, ui, L } = this; w.fuelle(C.schatten); w.oy = 0; ui.fuelle(LEER); ui.oy = 0; ui.texte = []; L.alles(0);
    if (t < z.wahl) this.anfang(t); else if (t < z.fund) this.auswahl(t); else if (t < z.kampf) { this.fund(t); } else if (t < z.sieg) this.kampf(t); else this.geschafft(t);
    this.kennung(t >= z.fund + .5);
  }

  /** „Werbung“ und das Produktwort; lange Wörter in der schmalen Schrift, damit sie nicht unter die Knöpfe von TikTok geraten. */
  kennung(mitWort) { const { ui, cfg } = this, b = pille(ui, 8, 33, 'Werbung', false); if (mitWort) pille(ui, 11 + b, 33, cfg.wort, true, { duenn: 19 + b + breite(cfg.wort) > 154 }); }

  // ---------- 1 Schauplatz ----------
  szene(t, gut, kam) {
    const { w, ui, L } = this, q = gut ? this.nachher : this.vorher;
    for (let y = 0; y < H; y++) { const v = Math.min(H - 1, y + kam) * B; w.d.set(q.d.subarray(v, v + B), y * B); }
    w.oy = ui.oy = -kam; this.ort.leben(w, ui, t, gut, { grund: q, produkt: this.klein });
  }
  anfang(t) {
    const z = this.z, { w, L, cfg } = this, kam = Math.round(5 * anteil(t, 0, z.wahl)), sch = t > z.not && t < z.not + 1;
    this.szene(t, false, kam);
    if (this.ort.figur) setzeFigur(w, { augen: this.blinzelt(t) ? 'zu' : sch ? 'weit' : 'auf', mund: sch ? 'auf' : 'zu', arme: cfg.ort === 'bahnhof' || cfg.ort === 'sofaKatze' ? 'spiel' : cfg.ort === 'konzert' ? 'hoch' : 'ruhig', sitz: cfg.ort === 'bahnhof' || cfg.ort === 'sofaKatze', links: cfg.ort === 'winter' || cfg.ort === 'sofaFleck', hopp: sch && t < z.not + .3 ? Math.round(Math.sin((t - z.not) / .3 * Math.PI) * 5) : 0 }, ...this.ort.figur);
    w.oy = this.ui.oy = 0; this.ort.vorn?.(w, t); this.ort.licht(L, false, t);
    if (sch && this.ort.figur) { const x = this.ort.figur[0] - 4; schrift(this.ui, '!', x, 137 - Math.round(E.feder(anteil(t, z.not, z.not + .4)) * 4) - kam, C.sRot, { gross: 2, kontur: T, dick: 1, fall: 1, deko: true }); }
    this.logo(cfg.logo[0], cfg.logo[1], 0, t > z.not && t < z.not + .3 ? takt(t, 16) % 2 : true);
    if (t < z.not) this.sprich(this.teile(cfg.texte[0]), t + .8, 0, 40); else this.sprich(this.teile(cfg.texte[1]), t, z.not, 36);
  }
  teile(s, c) { if (breite(s) <= 139) return [c ? [s, c] : s]; const v = s.split(' '); let k = 1; while (k < v.length && breite(v.slice(0, k + 1).join(' ')) <= 139) k++; return [v.slice(0, k).join(' '), v.slice(k).join(' ')].map((q) => (c ? [q, c] : q)); }

  // ---------- 2 Was nimmst du? ----------
  /** Hintergrund für Nahaufnahmen, passend zum Schauplatz. */
  nah() {
    const f = new Flaeche(B, H), o = this.cfg.ort, K = [C.sPetrol, C.sPetrol2];
    if (o === 'bad') return f.kasten(0, 0, B, H, (x, y) => { const i = x % 30, j = (y + 8) % 26, r = Math.floor((y + 8) / 26); return i > 27 || j > 23 ? C.papier : i === 1 || j === 1 ? C.weiss : r === 3 ? C.orange3 : zufall(Math.floor(x / 30), r) > .6 ? PET[4] : PET[5]; });
    if (o === 'kueche') return f.kasten(0, 0, B, H, (x, y) => { const r = Math.floor(y / 17), i = (x + (r % 2) * 17) % 34, j = y % 17; return i > 31 || j > 14 ? PET[4] : j < 2 ? C.weiss : zufall(Math.floor((x + (r % 2) * 17) / 34), r) > .75 ? C.papier2 : C.papier; });
    if (o.startsWith('garage')) return f.kasten(0, 0, B, H, (x, y) => { const r = Math.floor(y / 20), i = (x + (r % 2) * 22) % 44, j = y % 20, z = zufall(Math.floor((x + (r % 2) * 22) / 44), r); return i > 41 || j > 17 ? C.putz1 : j < 2 ? C.putz3 : z > .75 ? C.putz1 : zufall(x, y) > .96 ? C.putz1 : C.putz2; });
    if (o === 'schlafen') return f.kasten(0, 0, B, H, (x, y) => { const s = (x + 10) % 40, v = (y + (Math.floor((x + 10) / 40) % 2) * 20) % 40; return (Math.abs(s - 20) + Math.abs(v - 20) < 5) ? C.blau4 : Math.floor(x / 20) % 2 ? C.blau2 : C.blau1; });
    if (o === 'strasse' || o === 'winter' || o === 'camping' || o === 'bahnhof' || o === 'konzert') { const q = this.vorher; for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) f.d[y * B + x] = q.d[Math.min(H - 1, 96 + Math.floor(y / 2)) * B + 46 + (x >> 1)]; if (o === 'konzert') f.kasten(0, 0, B, H, (x, y) => (punkt(x, y) < .5 + Math.sin(x * .06 + 1) * .4 - y / 420 ? K[1] : C.sNacht)); return f; }
    return f.kasten(0, 0, B, H, (x, y) => { const i = x % 30, j = y % 30, r = Math.hypot(i - 22, j - 16); return r < 1.6 ? PET[2] : r < 3 ? PET[4] : Math.floor(x / 15) % 2 ? PET[3] : PET[2]; });
  }
  auswahl(t) {
    const z = this.z, { w, ui, L, cfg } = this, A = t < z.eins ? 0 : t < z.zwei ? 1 : t < z.nimm ? 2 : 3, oben = 42, W = A === 1 || A === 2 ? cfg.falsch[A - 1] : null, seit = A === 1 ? t - z.eins : A === 2 ? t - z.zwei : 0, wirkt = W && seit > .28;
    w.d.set(this.nahbild.d);
    const o = !W || !wirkt ? { augen: A === 3 ? 'auf' : this.blinzelt(t + .2) ? 'zu' : 'weit', mund: A === 3 ? 'froh' : 'zu', blick: A === 0 ? (t < z.wahl + .45 ? -1 : t < z.wahl + .8 ? 1 : 0) : W ? .8 : 0 } : { ...W.gesicht, blick: W.ding ? .7 : Math.sin(t * 6) * .8 };
    const zitter = wirkt && W.gesicht.augen === 'genervt' ? [0, 1, 0, -1][takt(t, 14) % 4] : 0;
    w.setze(bueste(o), 25 + zitter, oben + (A === 3 ? -Math.round(Math.abs(Math.sin((t - z.nimm) * 9)) * 4) : 0));
    const dunkel = wirkt && W.ding === 'dunkel';
    if (W?.ding && W.ding !== 'dunkel' && seit > .1) { const y = 166 + Math.round((1 - auslauf(anteil(seit, .1, .3))) * 60); REQUISIT[W.ding](w, 150, y, t); faust(w, 150, y); }
    L.alles(1.8); L.kreis(90, oben + 60, 118, 3.3, .8); if (dunkel) { L.alles(.12); for (const s of [-1, 1]) if (o.augen !== 'froh') { ui.oval(90 + zitter + s * 14, oben + 70, 7, 8, C.sWeiss); ui.scheibe(90 + zitter + s * 14, oben + 71, 2.5, T); } else ui.bogen([[90 + s * 14 - 7, oben + 73], [90 + s * 14, oben + 64], [90 + s * 14 + 7, oben + 73]], C.sWeiss, 3); }
    if (wirkt) { const p = E.feder(anteil(seit, .28, .6)), b = breite(W.ruf) + 12, x = Math.min(116, 153 - b); if (p > .4) this.blase(x, 48 + Math.round((1 - p) * 6), W.ruf, { zipfel: 9, richtung: -6 }); }
    const y0 = 172, pos = A < 2 ? 0 : A - 1; fenster(ui, 6, y0, 168, 83); schrift(ui, 'Was nimmst du?', 15, y0 + 8, T); ui.kasten(15, y0 + 19, 100, 1, C.sGrau2);
    [cfg.falsch[0].wahl, cfg.falsch[1].wahl, cfg.wort].forEach((s, i) => { if (t < z.wahl + .2 + i * .13) return; const y = y0 + 27 + i * 18, dran = i === pos && t > z.wahl + .6, nimm = i === 2 && A === 3, blitz = nimm && takt(t, 10) % 2; if (dran) ui.kasten(26, y - 4, breite(s) + 10, 15, blitz ? C.sGelb : nimm ? ORANGE : C.sPapier2); schrift(ui, s, 31, y, nimm && !blitz ? C.sWeiss : i < pos ? C.sGrau2 : T); if (i < pos) ui.kasten(31, y + 3, breite(s), 1, C.sGrau2); });
    if (t > z.wahl + .6) this.cursor(12 + (takt(t, 4) % 2), y0 + 26 + pos * 18);
  }

  // ---------- 4 Der Gegner ----------
  kampf(t) {
    const z = this.z, { w, ui, L, cfg } = this, G = cfg.gegner, tr = z.hiebe.findLastIndex((h) => t > h + .55), hieb = tr >= 0 ? t - z.hiebe[tr] - .55 : 9, aus = anteil(t, z.besiegt, z.besiegt + .75), froh = G.bild === 'katze' && t > z.hiebe[2] + .5;
    w.d.set(this.nahbild.d);
    const kommt = E.rueck(anteil(t, z.kampf + .1, z.kampf + .55)), cx = Math.round(mix(250, 112, kommt)) + (hieb < .3 ? [0, 4, -3, 2][takt(t, 24) % 4] : 0), cy = 118 + Math.round(Math.sin(t * 3) * 1.5), bild = GEGNER[G.bild]({ t, zu: hieb < .35 && !froh, text: G.text, froh }), blitz = hieb < .24 && takt(t, 22) % 2;
    const farbe = blitz ? (c) => (c === C.tinte ? c : C.sWeiss) : null;
    // Besiegt: der Gegner löst sich in aufsteigende Punkte auf, die Katze bleibt
    if (aus > 0 && G.bild !== 'katze') { for (let y = 0; y < bild.h; y++) for (let x = 0; x < bild.b; x++) { const c = bild.d[y * bild.b + x]; if (c === LEER) continue; const s = zufall(x >> 1, y >> 1, 5), a = eng(aus * 1.9 - s * .9 + (1 - y / bild.h) * -.1); if (a <= 0) w.px(cx - 56 + x, cy - 56 + y, c); else if (a < 1 && ((x + y) & 1)) w.px(cx - 56 + x + Math.sin(s * 40 + a * 6) * 9 * a, cy - 56 + y - a * a * 74, a > .45 ? C.sGelb : c); } }
    else if (G.bild === 'katze') w.setze(bild, cx - 62, cy - 62 - (froh ? Math.round(Math.abs(Math.sin(t * 8)) * 5) : 0), { farbe });
    else w.setze(bild, cx - 56, cy - 56, { farbe });
    L.alles(1.15); L.kreis(112, 116, 84, 3.4, .75);
    // Das Produkt tritt links an
    const da = E.rueck(anteil(t, z.kann - .15, z.kann + .2)), q = this.klein, stoss = tr < 2 || hieb < 9 ? z.hiebe.reduce((s, h) => s + Math.sin(anteil(t, h, h + .3) * Math.PI), 0) : 0, px = Math.round(mix(-60, 36, da) + stoss * 7), py = 146 + Math.round(Math.sin(t * 4) * 1.5);
    if (da > 0) { w.setze(q, px - (q.b >> 1), py - (q.h >> 1)); L.kreis(px, py, 48, 3.2, .7); }
    z.hiebe.forEach((h, n) => { const p = anteil(t, h + .12, h + .85); if (p > 0 && p < 1) wurf[cfg.wurf](this, p, px + 18, py - 6, cx, cy, t, n); });
    if (hieb < .3 && tr >= 0) this.stern(cx + [-22, 20, 0][tr], cy + [-26, 10, -8][tr], ['Zack!', 'Bäm!', 'Wumm!'][tr], hieb * 9);
    // Fenster: Ansage, dann die drei Fähigkeiten, dann der Sieg
    const rest = [1, .64, .3, 0][tr + 1] ?? 1, alt = [1, .64, .3, 0][Math.max(0, tr)], voll = tr < 0 ? 1 : mix(alt, rest, anteil(hieb, 0, .35)), bx = Math.round(mix(-124, 8, auslauf(anteil(t, z.kampf + .3, z.kampf + .55))));
    fenster(ui, bx, 49, 112, 25, { linie: false }); if (bx > 0) schrift(ui, froh ? 'Glückliche Katze' : G.name, bx + 7, 54, T); ui.kasten(bx + 7, 64, 98, 6, T); ui.kasten(bx + 8, 65, 96, 4, C.sGrau); ui.kasten(bx + 8, 65, Math.round(96 * voll), 4, voll > .5 ? C.sGruen : voll > .32 ? C.sGelb : C.sRot);
    if (t < z.kann - .1) { const passt = breite(G.da.join(' ')) <= 139; this.sprich(passt ? [G.da.join(' ')] : G.da, t, z.kampf + .15, 32); }
    else if (t < z.besiegt) {
      const y0 = 172, pos = z.hiebe.findLastIndex((h) => t > h - .18); fenster(ui, 6, y0, 168, 83); schrift(ui, cfg.wort, 15, y0 + 8, ORANGE); ui.kasten(15, y0 + 19, 100, 1, C.sGrau2);
      cfg.kann.forEach((s, i) => { const y = y0 + 27 + i * 18, an = i === pos, tipp = an && t < z.hiebe[i] + .12; if (an) ui.kasten(26, y - 4, breite(s) + 10, 15, tipp ? C.sGelb : ORANGE); schrift(ui, s, 31, y, an && !tipp ? C.sWeiss : T); });
      this.cursor(12 + (takt(t, 4) % 2), y0 + 26 + Math.max(0, pos) * 18);
    } else this.sprich(this.teile(cfg.besiegt || `${G.name} besiegt!`), t, z.besiegt, 40);
    const e = anteil(t, z.kampf, z.kampf + .25); if (e < 1) for (let i = 0; i < 16; i++) ui.kasten(i % 2 ? 0 : B * e, i * 20, B * (1 - e), 20, C.sDunkel);
  }

  // ---------- 5 Geschafft ----------
  geschafft(t) {
    const z = this.z, { w, ui, L, cfg } = this, p = t - z.sieg, hell = p > .12;
    this.szene(t, hell, 0);
    if (this.ort.figur) setzeFigur(w, { arme: 'hoch', mund: 'froh', augen: 'froh', links: cfg.ort === 'winter', hopp: Math.round(Math.abs(Math.sin(t * 9)) * 7) }, ...this.ort.figur);
    w.oy = ui.oy = 0; this.ort.vorn?.(w, t); this.ort.licht(L, hell, t); if (p > .06 && p < .2) L.alles(4);
    this.logo(cfg.logo[2], cfg.logo[3], 0, hell); if (hell) this.funken(t, [[14, 60, 0], [158, 56, .3], [150, 100, .5], [24, 104, .7], [100, 118, .2]]);
    if (t < z.karte + .6) this.sprich(p < .85 ? ['Geschafft!'] : this.teile(cfg.fertig), t, p < .85 ? z.sieg : z.sieg + .85, 38);
  }
}

// ---------- Womit das Produkt trifft: p 0–1, von (x0, y0) nach (x1, y1) ----------
const strom = (n, p, tu) => { for (let i = 0; i < n; i++) { const q = eng((p * 1.5 - i / n * .5) / 1); if (q > 0 && q < 1) tu(q, i); } };
const wurf = {
  dampf: (S, p, x0, y0, x1, y1, t) => strom(26, p, (q, i) => { const r = 3 + q * 9, x = mix(x0, x1, q) + Math.sin(i * 2.3 + t * 6) * q * 24, y = mix(y0, y1, q) + Math.cos(i * 3.1) * q * 26 - q * 8; S.w.scheibe(x, y, r * (1 - Math.max(0, q - .7) * 2.4), i % 3 ? C.sWeiss : C.sGrau2); }),
  luft: (S, p, x0, y0, x1, y1, t) => strom(18, p, (q, i) => { const y = mix(y0, y1, q) + (i % 6 - 2.5) * 7 * (.3 + q); S.w.linie(mix(x0, x1, q) - 13, y, mix(x0, x1, q) + 6, y - 2, i % 2 ? C.sWeiss : C.sTv2, 2); }),
  funk: (S, p, x0, y0, x1, y1) => strom(4, p, (q) => { const w = Math.atan2(y1 - y0, x1 - x0), r = q * Math.hypot(x1 - x0, y1 - y0) * 1.1; for (const [d, c] of [[5, C.sTinte], [3, C.sGruen]]) { let v = null; for (let a = -.6; a <= .61; a += .1) { const n = [x0 + Math.cos(w + a) * r, y0 + Math.sin(w + a) * r]; if (v) S.w.linie(v[0], v[1], n[0], n[1], c, d); v = n; } } }),
  licht: (S, p, x0, y0, x1, y1) => { const w = Math.atan2(y1 - y0, x1 - x0), k = Math.sin(p * Math.PI); for (let y = 40; y < 172; y++) for (let x = x0; x < B; x++) { const a = Math.abs(Math.atan2(y - y0, x - x0) - w); if (a < .42 && punkt(x, y) < k * (1 - a / .42) * .9) S.w.px(x, y, C.sCreme); } S.L.kegel(x0, y0, w, .6, 190, 4); },
  wellen: (S, p, x0, y0, x1, y1, t) => { const F6 = [C.sTv1, C.sPetrol3, C.sGelb, C.sOrange3, C.sRot, C.sTv2]; for (let i = 0; i < 6; i++) { let v = null; const L = Math.min(1, p * 1.6), ab = Math.max(0, p * 1.6 - .8) * 1.2; for (let q = ab; q <= L; q += .05) { const n = [mix(x0, x1 + 16, q), mix(y0, y1, q) + (i - 2.5) * 8 * q + Math.sin(q * 11 - t * 12 + i) * 6 * q]; if (v) S.w.linie(v[0], v[1], n[0], n[1], F6[i], 3); v = n; } } },
  kaffee: (S, p, x0, y0, x1, y1) => strom(20, p, (q, i) => { const x = mix(x0, x1, q) + (zufall(i, 1) - .5) * 40 * q, y = mix(y0, y1, q) - Math.sin(q * Math.PI) * 34 + (zufall(i, 2) - .5) * 36 * q, r = 2.4 + zufall(i, 3) * 3; S.w.scheibe(x, y, r + 1, C.sTinte); S.w.scheibe(x, y, r, i % 3 ? C.haar3 : C.haar4); S.w.px(x - 1, y - 1, C.sWeiss); }),
  blasen: (S, p, x0, y0, x1, y1, t) => strom(26, p, (q, i) => { const x = mix(x0, x1, q) + Math.sin(i * 1.7 + t * 5) * 26 * q, y = mix(y0, y1, q) + Math.cos(i * 2.9 + t * 4) * 30 * q, r = 2 + zufall(i, 3) * 6; S.w.oval(x, y, r, r, (nx, ny) => { const d = nx * nx + ny * ny; return d > .62 ? C.sTv1 : d < .12 && nx < 0 ? C.sWeiss : null; }); S.w.px(x - r * .4, y - r * .5, C.sWeiss); S.w.px(x - r * .4 + 1, y - r * .5, C.sWeiss); }),
  blitz: (S, p, x0, y0, x1, y1, t) => { if (p > .8) return; for (let k = 0; k < 3; k++) { const P = [[x0, y0]]; for (let i = 1; i < 7; i++) { const q = i / 6; P.push([mix(x0, x1, q) + (zufall(i, k, takt(t, 16)) - .5) * 18, mix(y0, y1, q) + (zufall(k, i, takt(t, 16) + 3) - .5) * 26 + (k - 1) * 10 * q]); } for (const [d, c] of [[6, C.sTinte], [4, C.sGelb], [2, C.sWeiss]]) for (let i = 0; i + 1 < P.length; i++) S.w.linie(...P[i], ...P[i + 1], c, k ? Math.max(1, d - 2) : d); } },
  wasser: (S, p, x0, y0, x1, y1) => strom(30, p, (q, i) => { const x = mix(x0, x1, q) + (zufall(i, 1) - .5) * 44 * q, y = mix(y0, y1, q) - Math.sin(q * Math.PI) * 22 + (zufall(i, 2) - .5) * 46 * q, r = 1.6 + zufall(i, 3) * 3; S.w.scheibe(x, y, r, i % 4 ? C.sTv1 : C.sWeiss); S.w.px(x - 1, y - 1, C.sWeiss); }),
  magnet: (S, p, x0, y0, x1, y1) => strom(9, p, (q, i) => { const w = i * .7, x = mix(x0, x1, q) + Math.cos(w * 3) * 30 * q, y = mix(y0, y1, q) + Math.sin(w * 3) * 30 * q - Math.sin(q * Math.PI) * 16; S.w.scheibe(x, y, 7, C.sTinte); S.w.scheibe(x, y, 5.6, C.grau4); S.w.scheibe(x - 1, y - 1, 3, C.weiss); S.w.kasten(x - 5, y + 1, 11, 3, C.sOrange); }),
  scheibe: (S, p, x0, y0, x1, y1, t, n) => { const q = eng(p * 1.15), bogen = [-46, 34, -30][n], x = mix(x0, x1 + 60, q), y = mix(y0, y1 - 6, q) + Math.sin(q * Math.PI) * bogen, k = Math.abs(Math.cos(t * 16)); for (let i = 1; i < 5; i++) { const a = eng(q - i * .05); S.w.linie(mix(x0, x1 + 60, a) - 5, mix(y0, y1 - 6, a) + Math.sin(a * Math.PI) * bogen, mix(x0, x1 + 60, a) + 5, mix(y0, y1 - 6, a) + Math.sin(a * Math.PI) * bogen, i < 3 ? C.sWeiss : C.sGrau2); } S.w.oval(x, y, 13, 4 + k * 3, C.sTinte); S.w.oval(x, y, 11, 2 + k * 3, C.sOrange2); S.w.oval(x, y - 1, 6, 1 + k, C.sOrange3); }
};

export async function baue(F) {
  const { cfg, z, g } = F, e = cfg.ende;
  await F.schriften({ Chivo: ['/schriften/chivo-latin.woff2', '400 800'] });
  const foto = await F.bild(cfg.foto), hoch = foto.height > foto.width, gross = ausProdukt(foto, 136, 104), spiel = new Abenteuer(cfg, gross, ausProdukt(foto, 58, 62));
  const kb = flaeche(B, H), kg = kb.getContext('2d'), daten = kg.createImageData(B, H), u32 = new Uint32Array(daten.data.buffer);
  const farbig = (f) => { const c = flaeche(f.b, f.h), q = c.getContext('2d'), d = q.createImageData(f.b, f.h), u = new Uint32Array(d.data.buffer); f.d.forEach((n, i) => { u[i] = n === LEER ? 0 : LUT[3][n]; }); q.putImageData(d, 0, 0); return c; }, pixelfoto = farbig(ausProdukt(foto, 150, 68));

  F.klang(0, 'pixel', .6); F.klang(z.not, 'fehler', .55); F.klang(z.wahl, 'whoosh', .45); F.klang(z.wahl + .6, 'pixel', .6);
  for (const [t, w] of [[z.eins, cfg.falsch[0]], [z.zwei, cfg.falsch[1]]]) { F.klang(t, 'pixel', .6); F.klang(t + .3, w.ding === 'dunkel' ? 'schalter' : 'fehler', .5); }
  F.klang(z.nimm, 'pixel', .7); F.klang(z.nimm + .12, 'muenze', .8); F.klang(z.fund, 'steigt', .5); F.klang(z.fund + .45, 'muenze', 1); F.klang(z.kampf, 'tief', .9); F.klang(z.kampf + .5, 'knall', .5);
  z.hiebe.forEach((h, n) => { F.klang(h - .15, 'pixel', .6); F.klang(h + .12, { dampf: 'dampf', luft: 'luft', funk: 'pieps', licht: 'schimmer', wellen: 'schimmer', kaffee: 'giessen', blasen: 'blubb', blitz: 'stoerung', wasser: 'giessen', magnet: 'klack', scheibe: 'zug' }[cfg.wurf], .7); F.klang(h + .55, 'aufprall', .7 + n * .15); });
  F.klang(z.besiegt, 'fall', .6); F.klang(z.sieg + .1, 'schimmer', .7); F.klang(z.sieg + .15, 'muenze', 1); F.klang(z.karte + .05, 'papier', .9); F.klang(z.wisch, 'wisch', .5); F.klang(z.wisch + .7, 'glanz', .5); F.klang(z.preis, 'stempel', .8); F.klang(z.link, 'klick', .8);

  const name = F.passend(e.name, 48, 720, { g: 700 }) >= 40 ? [e.name] : F.zeilen(e.name, 44, 720, { g: 700 }), npx = F.passend(name, name.length > 1 ? 44 : 48, 720, { g: 700 });
  // Helle Produkte brauchen im Rahmen einen dunkleren Grund
  const probe = gemalt(40, 40, (q) => q.drawImage(foto, 0, 0, 40, 40)).getContext('2d').getImageData(0, 0, 40, 40).data; let summe = 0, zahl = 0; for (let i = 0; i < probe.length; i += 4) if (probe[i + 3] > 200) { summe += .3 * probe[i] + .59 * probe[i + 1] + .11 * probe[i + 2]; zahl++; }
  const rahmen = summe / zahl > 188 ? C.petrol4 : C.sWeiss;
  const einsetzen = () => { kg.putImageData(daten, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(kb, 0, 0, 1080, 1920); g.imageSmoothingEnabled = true; };

  return (t) => {
    spiel.bild(t);
    const p = t - z.karte;
    if (p < 0) { einfaerben(spiel.w, spiel.L.d, spiel.ui, u32); einsetzen(); F.tx.push(...spiel.ui.texte); return; }
    // Papier kommt von oben herunter, unten gezackt wie ein Packzettel
    const { w, ui, L } = spiel, unten = Math.round(mix(0, 268, weich(anteil(Math.floor(p * 20 + 1) / 20, 0, .55)))), dy = unten - 268, P = 40;
    if (p > .5) { ui.fuelle(LEER); ui.texte = []; spiel.kennung(true); } else ui.texte = [];
    for (let x = 0; x < B; x++) { const h = unten + 3 - Math.abs(x % 6 - 3); for (let y = 0; y <= h && y < H; y++) { if (y < 48 && ui.d[y * B + x] !== LEER && y > 32) continue; ui.d[y * B + x] = y === h ? C.sGrau2 : C.sPapier; } }
    schrift(ui, 'Das gibt es', 9, 50 + dy, HELL, { gross: 2, kontur: T, dick: 1, fall: 1 });
    fenster(ui, 6, 87 + dy, 168, 78, { linie: false }); ui.kasten(8, 89 + dy, 164, 74, rahmen);
    // Figur springt neben dem Preis, das Fenster unten nennt den Link
    const an = t > z.link, fig = new Flaeche(B, H); if (p > .9) { const lauf = anteil(p, .9, 1.6); setzeFigur(fig, { links: true, geh: lauf < 1 ? takt(t, 16) % 8 / 8 : undefined, arme: an ? 'hoch' : 'ruhig', mund: an ? 'froh' : 'zu', augen: an ? 'froh' : spiel.blinzelt(t) ? 'zu' : 'auf', hopp: an ? Math.round(Math.abs(Math.sin((t - z.link) * 7)) * 5) : 0 }, Math.round(mix(204, 146, lauf)), 214); fig.d.forEach((c, i) => { if (c !== LEER) ui.d[i] = c; }); }
    fenster(ui, 6, 214 + dy, 168, 44);
    if (p > .5) { const s = e.cta; if (t > z.link - .1) { const blink = t > z.link + .6 && t < z.link + .95 && takt(t, 12) % 2; ui.kasten(26, 221, breite(s) + 10, 15, blink ? C.sGelb : ORANGE); schrift(ui, s, 31, 225, blink ? T : C.sWeiss); schrift(ui, 'Nochmal spielen', 31, 241, C.sGrau2); spiel.cursor(12 + (takt(t, 4) % 2), 224); } else spiel.sprichZeile(ui, 'Ganz ohne Pixel.', t, z.karte + .9); }
    einfaerben(w, L.d, ui, u32); einsetzen(); F.tx.push(...ui.texte);
    // Echt: Foto, Schrift und Preis
    g.save(); g.translate(0, dy * GROB);
    const wisch = weich(anteil(t, z.wisch, z.wisch + .7)), X = 48, Y = 534, KB = 984, KH = 444, nah = 1 + .05 * anteil(t, z.wisch, cfg.dauer), k = Math.min(900 / foto.width, 408 / foto.height) * nah, fb = foto.width * k, fh = foto.height * k, fx = X + KB / 2 - fb / 2, fy = Y + KH / 2 - fh / 2, gx = mix(fx - 40, fx + fb + 40, wisch);
    g.beginPath(); g.rect(X, Y, KB, KH); g.clip();
    g.save(); g.beginPath(); g.rect(X, Y, gx - X, KH); g.clip(); g.drawImage(foto, fx, fy, fb, fh); g.restore();
    if (wisch < 1) { g.save(); g.beginPath(); g.rect(gx, Y, 1080, KH); g.clip(); g.imageSmoothingEnabled = false; const rx = fb / (pixelfoto.width - 2), ry = fh / (pixelfoto.height - 2); g.drawImage(pixelfoto, fx - rx, fy - ry, fb + 2 * rx, fh + 2 * ry); g.imageSmoothingEnabled = true; g.restore(); if (wisch > 0) { g.fillStyle = '#B83A0B'; g.fillRect(gx - 4, Y, 8, KH); } }
    g.restore();
    F.absatz('wirklich.', 50, 490, 94, 800, { g: 800, p: anteil(t, z.wisch - .1, z.wisch + .35), lauf: -.02 });
    F.absatz(name, 50, name.length > 1 ? 1042 : 1050, npx, 900, { g: 700, p: anteil(t, z.wisch, z.wisch + .5), lauf: -.005 });
    const pp = E.feder(anteil(t, z.preis - .05, z.preis + .45)), py = 1206; if (pp > 0) { g.save(); g.translate(48, py); g.scale(mix(.7, 1, pp), mix(.7, 1, pp)); F.text(e.preis, 0, 0, name.length > 1 ? 128 : 140, { g: 800, a: eng(pp * 4), lauf: -.02 }); g.restore(); F.text(e.versand, 50, py + 52, 35, { g: 500, a: anteil(t, z.preis + .12, z.preis + .35) }); }
  };
}
Abenteuer.prototype.sprichZeile = function sprichZeile(ui, s, t, ab) { const n = Math.floor((t - ab) * 30); if (n > 0) schrift(ui, s.slice(0, n), 15, 232, T); };
