// Die Geschichte „Strom weg!“ in sieben Szenen (Haus, Auswahl, Fund, Treppe, Kellermonster, Sicherungskasten, Licht an). Jede Szene füllt drei Ebenen:
// w (Welt, wird beleuchtet), L (Licht, Stufen 0–4) und ui (Fenster und Schrift, leuchten selbst). Zeiten kommen aus der Konfiguration.
import { B, H, F, Flaeche, Licht, LEER, EIGEN, reihe, eng, mix, anteil, weich, auslauf, zufall, punkt, schrift, breite, fenster, pille } from './pixel.js';
import { haus, sofa, stehlampe, fernseher, waschmaschine, sicherungskasten, RAUM } from './haus.js';
import { setzeFigur, katzeKlein, klotz } from './figur.js';
import { bueste, kerze, faust, katzeGross, kastenGross, zeiger } from './gross.js';
const T = F.sTinte, OR = F.sOrange, PET = reihe('petrol', 0, 5), HOLZ = reihe('holz', 0, 5), takt = (t, je) => Math.floor(t * je), feder = (x) => x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-6 * x) * Math.cos(9 * x) * (1 - x);
const LOGO = (r) => r < 2 ? F.sCreme : r < 4 ? F.sGelb : r < 6 ? F.sOrange3 : F.sOrange2, MATT = (r) => r < 3 ? F.sMond : r < 6 ? F.sGrau2 : F.sBlau;

export class Spiel {
  constructor(cfg, lampe) { this.z = cfg.zeiten; this.s = cfg.saetze; this.lampe = lampe; this.haus = haus(); this.w = new Flaeche(); this.ui = new Flaeche(); this.L = new Licht(); this.katzeDa = katzeGross({ augen: 'auf' }); this.bank = {}; }
  bild(t) {                                                              // rechnet das Bild zur Zeit t; Rückgabe: Abdunklung 0–1
    const z = this.z, { w, ui, L } = this; w.fuelle(F.schatten); ui.fuelle(LEER); ui.texte = []; L.alles(0); this.dunkel = 0;
    if (t < z.wahl) this.hausSzene(t); else if (t < z.fund) this.wahl(t); else if (t < z.haende) this.fund(t); else if (t < z.treppe) this.haende(t); else if (t < z.monster) this.treppe(t); else if (t < z.kasten) this.monster(t); else if (t < z.licht) this.kasten(t); else if (t < z.karte) this.lichtAn(t); else this.schluss(t);
    pille(ui, 8, 33, 'Werbung', false); return this.dunkel;
  }
  /* ---------- Bausteine ---------- */
  welt(kam) { const { w, haus: q } = this; w.d.set(q.d.subarray(kam * B, kam * B + B * H)); w.oy = -kam; }
  sprich(zeilen, t, ab, tempo = 30, platz = false) {                                    // Textfenster unten, Buchstabe für Buchstabe
    const { ui } = this; fenster(ui, 6, 211, 168, 44); let n = Math.floor((t - ab) * tempo); const y0 = platz ? 219 : zeilen.length > 1 ? 219 : 227; zeilen.forEach((q, i) => { const [s, c] = Array.isArray(q) ? q : [q, T]; if (n > 0) schrift(ui, s.slice(0, n), 15, y0 + i * 15, c); n -= s.length; }); if (n > 6 && takt(t, 3) % 2) ui.form([[160, 244], [168, 244], [164, 249]], OR);
  }
  blase(x, y, s, o = {}) { const { ui } = this, b = breite(s) + 12; ui.kasten(x + 1, y, b - 2, 17, T); ui.kasten(x, y + 1, b, 15, T); ui.kasten(x + 2, y + 1, b - 4, 15, F.sWeiss); ui.kasten(x + 1, y + 2, b - 2, 13, F.sWeiss); const zx = x + (o.zipfel ?? 8); ui.form([[zx - 1, y + 15], [zx + 8, y + 15], [zx + (o.richtung ?? -4), y + 24]], T); ui.form([[zx + 1, y + 14], [zx + 6, y + 14], [zx + (o.richtung ?? -4) + 1, y + 21]], F.sWeiss); schrift(ui, s, x + 6, y + 5, T); }
  stern(cx, cy, s, p, c = F.sGelb) {                                      // Comic-Stern mit Wort, springt auf
    if (p <= 0) return; const { ui } = this, k = p < .3 ? .7 : p < .6 ? 1.12 : 1, r = breite(s) * .62 + 9, P = (a, m, d) => Array.from({ length: 22 }, (_, i) => { const w = i / 22 * Math.PI * 2 + a, q = (i % 2 ? r * m * .72 : r * m) * k + d; return [cx + Math.cos(w) * q, cy + Math.sin(w) * q * .62]; });
    ui.form(P(.1, 1, 3), T); ui.form(P(.1, 1, 0), c); ui.form(P(.24, .78, 0), F.sCreme); schrift(ui, s, cx, cy - 3, T, { mitte: true });
  }
  logo(a, b, kam, hell) { const { ui } = this, c = hell ? LOGO : MATT; schrift(ui, a, 88, 48 - kam, c, { gross: 3, mitte: true, kontur: T, dick: 2, fall: 2 }); schrift(ui, b, 88, 75 - kam, c, { gross: 3, mitte: true, kontur: T, dick: 2, fall: 2 }); }
  blinzelt(t) { return (t * .55 + .3) % 1 < .07; }
  augen(p, t, links) { if (this.blinzelt(t)) return; const { ui } = this, v = links ? -1 : 1; for (const d of [0, 5]) { ui.kasten(p[0] + (links ? -d - 2 : d), p[1], 3, 4, F.sWeiss); ui.kasten(p[0] + (links ? -d - 2 : d + 1), p[1] + 1, 2, 3, T); } }
  staub(ox, oy, winkel, halb, lang, t) { const { w } = this, a = w.oy; w.oy = 0; for (let i = 0; i < 16; i++) { const r = 14 + zufall(i, 1) * (lang - 24), q = winkel + (zufall(i, 2) - .5) * 1.7 * halb + Math.sin(t * .8 + i) * .03, x = ox + Math.cos(q) * r, y = oy + Math.sin(q) * r + ((t * 5 + i * 7) % 9); if ((takt(t, 3) + i) % 4) w.px(x, y, F.gold4); } w.oy = a; }
  /* ---------- 1 Haus: Licht flackert und geht aus, Kamera zeigt den Keller ---------- */
  hausSzene(t) {
    const z = this.z, { w, ui, L } = this, an = t < .14 || (t > .22 && t < .36) || (t > .42 && t < z.aus), fahrt = weich(anteil(t, z.fahrt, z.fahrt + .95)), drift = Math.round(6 * anteil(t, z.aus, z.fahrt)), kam = drift + Math.round(256 * fahrt) + Math.round(6 * anteil(t, z.fahrt + .95, z.wahl)), [o, u] = RAUM.wohnen, ku = RAUM.keller[1];   // Kamera steht nie ganz still
    this.welt(kam); stehlampe(w, 13, u, an); sofa(w, 20, u); fernseher(w, 96, u, an, t); waschmaschine(w, 92, ku); sicherungskasten(w, 142, RAUM.keller[0] + 34, false);
    const g = setzeFigur(w, { sitz: true, arme: 'spiel', augen: an ? 'auf' : 'zu', mund: t > z.aus && t < z.aus + 1.1 ? 'auf' : 'zu' }, 42, u - 1); w.oy = 0;
    L.alles(.55); if (an) { L.feld(0, o - kam, B, u - o + 8, 2.55); L.kreis(13, o + 26 - kam, 74, 3.9, .8, [o - kam, u + 8 - kam]); L.kreis(116, u - 28 - kam, 50, 3.5, .9, [o - kam, u + 8 - kam]); L.feld(0, 0, B, o - kam, 1.5); }
    else { L.feld(0, 0, B, Math.max(0, o - kam), 1.15); this.mondlicht(o - kam, u - kam); }
    if (!an) { this.augen([g.auge[0], g.auge[1] - kam], t); const p = anteil(t, z.aus, z.aus + .35), sx = 96 + 17, sy = u - 28 - kam; if (p < 1) { ui.kasten(sx - 13 * (1 - p), sy, 26 * (1 - p), p < .4 ? 2 : 1, F.sWeiss); } }
    this.logo('STROM', 'WEG!', kam - drift, an || t < z.aus); if (t > z.aus - .02 && t < z.aus + 1.0) this.stern(128, 150, 'Zack!', (t - z.aus + .02) * 6);
    if (t > z.fahrt + .75) { const kx = 107, ky = ku - 34 - 32 - kam; if (t > z.fahrt + 1.15 && !((t > z.fahrt + 1.55) && (t < z.fahrt + 1.66))) for (const d of [-6, 2]) { ui.kasten(kx + d, ky + 13, 4, 4, F.sAuge); ui.kasten(kx + d + 1, ky + 13, 2, 4, F.sAuge2); ui.kasten(kx + d + 1, ky + 14, 1, 3, T); }
      const hy = Math.round(Math.abs(Math.sin(t * 6)) * -3), q = RAUM.keller[0] + 34 - kam; L.kreis(154, q + 15, 24, 1.9, .9); ui.form([[147, q - 14 + hy], [161, q - 14 + hy], [154, q - 5 + hy]], T); ui.form([[149, q - 13 + hy], [159, q - 13 + hy], [154, q - 7 + hy]], F.sOrange2); if (takt(t, 2.5) % 2) ui.kasten(152, q + 26, 3, 2, F.schatten); }
    const s = this.s; if (t < z.satz2) this.sprich([s.weg], t + .8, 0, 40); else if (t < z.satz3) this.sprich(s.kasten, t, z.satz2); else this.sprich([s.keller], t, z.satz3);
  }
  mondlicht(o, u) { const { L } = this; for (let y = Math.max(0, o); y < Math.min(H, u + 2); y++) for (let x = 0; x < B; x++) { const v = (y - o - 12) / 32, m = x - (y - o - 12) * -.55; const i = y * B + x; let l = .62; if (y > u - 34 && m > 100 && m < 142 && (m < 119 || m > 123)) l = 1.55; else if (x > 72 && x < 110 && v > -.1 && v < 1.15) l = 1.7; if (l > L.d[i]) L.d[i] = l; } }
  /* ---------- 2 Auswahl: Handy, Kerze oder Stirnlampe ---------- */
  zimmer(t) { const { w } = this; w.oy = 0; w.kasten(0, 0, B, H, (x) => (Math.floor(x / 15) % 2 ? PET[3] : PET[2])); for (let x = 7; x < B; x += 30) for (let y = 16; y < H; y += 30) { w.scheibe(x + 15, y, 2.4, PET[4]); w.scheibe(x + 15, y, 1, PET[2]); }
    w.kasten(3, 44, 46, 74, F.tinte); w.kasten(4, 45, 44, 72, HOLZ[5]); w.kasten(8, 49, 36, 64, F.sNacht2); w.scheibe(30, 66, 9, F.sMond); w.scheibe(34, 64, 8, F.sNacht2); for (const [x, y] of [[13, 56], [18, 80], [38, 92], [14, 100], [27, 104]]) w.px(x, y, F.sMond); w.kasten(24, 49, 4, 64, HOLZ[4]); w.kasten(8, 79, 36, 4, HOLZ[4]); }
  wahl(t) {
    const z = this.z, { w, ui, L } = this, A = t < z.handy ? 0 : t < z.kerze ? 1 : t < z.waehle ? 2 : 3, x = 90, oben = 42; this.zimmer(t); let o, dx = 0;
    if (A === 0) o = { augen: this.blinzelt(t + .2) ? 'zu' : 'weit', mund: 'zu', blick: t < z.wahl + .45 ? -1 : t < z.wahl + .8 ? 1 : 0 }; else if (A === 1) { o = { augen: 'genervt', mund: 'handy', blick: Math.sin(t * 5) > 0 ? .6 : -.6 }; dx = t > z.handy + .55 && t < z.handy + 1.3 ? [0, 2, 0, -2][takt(t, 16) % 4] : 0; } else if (A === 2) o = { augen: t < z.pust ? 'auf' : 'weit', mund: t < z.pust ? 'zu' : 'pust', blick: .9, hoehe: .4 }; else o = { augen: 'auf', mund: 'froh', blick: 0 };
    w.setze(bueste(o), x - 65 + dx, oben); L.alles(.75); for (let y = 40; y < 200; y++) for (let i = 0; i < B; i++) { const l = 1.75 - i / 70 - Math.abs(y - 100) / 160; if (l > L.d[y * B + i]) L.d[y * B + i] = l; }
    if (A === 1) { L.kreis(x + dx, oben + 86, 60, 3.6, .85); L.kreis(x + dx, oben + 74, 100, 2, .9); if (t > z.handy + .35) this.blase(118, 48, 'Mmpf!', { zipfel: 9, richtung: -6 }); }
    if (A === 2) { const an = t < z.pust, kx = 152, ky = 166; kerze(w, kx, ky, an, t); faust(w, kx, ky - 3);
      if (an) L.kreis(kx, ky - 46, 92, 3.8, .9); else { L.kreis(kx, ky - 40, 34, 1.7, .9); const p = (t - z.pust) * 30; for (let i = 0; i < 9; i++) ui.scheibe(kx + Math.round(Math.sin(i * .9 + t * 6) * (1 + i * .5)), ky - 42 - i * 4 - p * .4, 1 + (i % 3 === 0), i % 2 ? F.sGrau2 : F.sGrau); if (t < z.pust + .5) this.stern(140, 74, 'Pfft!', (t - z.pust) * 7, F.sGrau2); } }
    if (A === 3) { L.alles(1.6); L.kreis(x, oben + 60, 100, 3.3, .8); }
    const y0 = 172, S = this.s.wahl; fenster(ui, 6, y0, 168, 83); schrift(ui, this.s.frage, 15, y0 + 8, T); ui.kasten(15, y0 + 19, 100, 1, F.sGrau2); const pos = A < 2 ? 0 : A - 1;
    S.forEach((s, i) => { if (t < z.wahl + .25 + i * .15) return; const y = y0 + 27 + i * 18, dran = i === pos && t > z.wahl + .7, nimm = i === 2 && t > z.nimm; if (dran) { ui.kasten(26, y - 4, breite(s) + 10, 15, nimm && takt(t, 10) % 2 ? F.sGelb : nimm ? OR : F.sPapier2); } schrift(ui, s, 31, y, nimm && !(takt(t, 10) % 2) ? F.sWeiss : T); });
    if (t > z.wahl + .7) this.cursor(12 + (takt(t, 4) % 2), y0 + 26 + pos * 18);
  }
  cursor(x, y) { const { ui } = this, P = ['.KK......', 'KooK.....', 'KoooKKKK.', 'KoooooooK', 'KooooKKK.', 'KooooK...', '.KooK....', '..KK.....']; P.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') ui.px(x + i, y + j, c === 'K' ? T : F.sOrange2); })); }
  /* ---------- 3 Fund: Strahlen, Lampe wächst aus groben Punkten ---------- */
  strahlen(cx, cy, w, a, b, n = 16) { const q = this.w; q.oy = 0; q.kasten(0, 0, B, H, (x, y) => { const v = (Math.atan2(y - cy, x - cx) / (Math.PI * 2) + 1 + w) * n % 1, r = Math.hypot(x - cx, y - cy); return v < .5 ? (punkt(x, y) < (r - 60) / 200 ? F.sGelb : a) : b; }); }
  funken(t, L_, c = F.sWeiss) { const { ui } = this; for (const [x, y, p] of L_) { const k = takt(t + p, 6) % 5; if (k > 2) continue; const r = [1, 3, 2][k]; ui.linie(x - r, y, x + r, y, T, 3); ui.linie(x, y - r, x, y + r, T, 3); ui.linie(x - r, y, x + r, y, c); ui.linie(x, y - r, x, y + r, c); } }
  fund(t) {
    const z = this.z, { w, ui, L } = this, p = t - z.fund, cy = 112 + Math.round(Math.sin(p * 4) * 2); L.alles(3); this.strahlen(90, 110, p * .012 * 4, F.sCreme, F.sGelb);
    const n = p < .1 ? 12 : p < .2 ? 8 : p < .32 ? 5 : p < .45 ? 3 : p < .55 ? 2 : 1, q = this.lampe, r = new Flaeche(q.b, q.h); for (let y = 0; y < q.h; y++) for (let x = 0; x < q.b; x++) { const X = Math.min(q.b - 1, Math.floor(x / n) * n + (n >> 1)), Y = Math.min(q.h - 1, Math.floor(y / n) * n + (n >> 1)); r.d[y * q.b + x] = q.d[Y * q.b + X]; } const mitRand = new Flaeche(q.b + 4, q.h + 4); mitRand.setze(r, 2, 2); mitRand.umriss(F.sTinte); w.gross(mitRand, 90, cy, .45 + .55 * feder(p / .55));
    if (p > .5) this.funken(t, [[24, 78, 0], [152, 70, .35], [160, 142, .1], [18, 140, .55], [90, 54, .75]]); this.sprich([this.s.erhaelt, [this.s.lampe, OR]], t, z.fund - .1, 26);
  }
  haende(t) {
    const z = this.z, { w, ui, L } = this, p = t - z.haende; L.alles(3); this.strahlen(90, 92, p * .05, F.sPetrol, F.sPetrol2, 14); w.d.forEach((c, i) => { if (c === F.sGelb) w.d[i] = F.sPetrol3; });
    w.setze(bueste({ augen: 'froh', mund: 'froh', lampe: 1, haende: 1, wink: takt(t, 10) / 10 * 2.2 }), 25, 78 + (p < .1 ? 14 : 0)); const cx = 90, cy = 78 + 44, r = 11 + (takt(t, 8) % 2) * 2; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .2; if (Math.sin(a) > .5) continue; const u = i % 2 ? 26 : 38; ui.form([[cx + Math.cos(a - .2) * r, cy + Math.sin(a - .2) * r], [cx + Math.cos(a) * (u + r), cy + Math.sin(a) * (u + r)], [cx + Math.cos(a + .2) * r, cy + Math.sin(a + .2) * r]], F.sCreme); }
    if (p > .35) { const y = 146 - Math.round(auslauf(anteil(p, .35, .75)) * 8); for (const x of [25, 133]) { schrift(ui, '+1', x, y, F.sGelb, { gross: 2, kontur: T, dick: 1, fall: 1 }); } }
    this.sprich(this.s.haende, t, z.haende - .1, 28);
  }
  /* ---------- 4 Treppe: drei Modi, Kopf neigen, Bauklotz ---------- */
  treppe(t) {
    const z = this.z, { w, ui, L } = this, kam = 142 + Math.round(9 * anteil(t, z.treppe, z.neigen)), fuss = (x) => x >= 136 ? 258 : 258 + 8 * Math.min(8, Math.floor((136 - x) / 12) + 1); this.welt(kam); const bx = 76, by = fuss(bx + 6);
    // Weg: erst stehen, dann zwei Stufen, stehen bleiben, über den Klotz springen
    let x = 158, geh = null, hopp = 0; const weg = [[z.los, 158], [z.los + .75, 112], [z.sprung, 112], [z.sprung + .5, 58], [z.monster, 40]]; for (let i = 0; i + 1 < weg.length; i++) if (t >= weg[i][0]) { x = mix(weg[i][1], weg[i + 1][1], anteil(t, weg[i][0], weg[i + 1][0])); geh = weg[i][1] !== weg[i + 1][1] && t < weg[i + 1][0] ? (t * 2.6) % 1 : null; } let y = fuss(x);
    if (t > z.sprung && t < z.sprung + .5) { const q = anteil(t, z.sprung, z.sprung + .5); y = mix(fuss(112), fuss(58), q); hopp = Math.round(Math.sin(q * Math.PI) * 22); geh = .25; }
    const modus = t < z.gedimmt ? 0 : t < z.sos ? 1 : 2, neig = weich(anteil(t, z.neigen, z.neigen + .35)), sos = modus === 2 && t < z.neigen ? [1, 0, 1, 0, 1, 0][Math.floor((t - z.sos) / .18)] ?? 1 : 1, an = sos;
    if (!(t > z.sprung + .1 && t < z.sprung + .02)) w.setze(klotz(), bx - 1, by - 12);
    const g = setzeFigur(w, { links: true, geh: geh == null ? undefined : takt(geh, 8) / 8, lampe: an, neig, hopp, augen: t > z.neigen ? (t < z.sprung ? 'runter' : 'weit') : this.blinzelt(t) ? 'zu' : 'auf', mund: t > z.klotz && t < z.sprung + .5 ? 'auf' : 'zu', arme: hopp ? 'hoch' : 'ruhig' }, Math.round(x), Math.round(y)); w.oy = 0;
    const [ox, oy] = [g.lampe[0], g.lampe[1] - kam], wi = mix(Math.PI * .955, Math.PI * .66, neig), halb = mix(.40, .46, neig), st = modus === 1 && t < z.neigen ? 2.1 : 4, grenze = [RAUM.treppe[0] - kam, RAUM.treppe[1] + 8 - kam]; L.alles(.5);
    L.kreis(ox + 10, oy + 16, 34, an ? Math.min(2.6, st * .8) : 1.1, .75, grenze); if (an) { L.kegel(ox, oy, wi, halb, 190, st, grenze); L.kreis(ox, oy, 24, st * .85, .9, grenze); this.staub(ox, oy, wi, halb, 120, t); ui.scheibe(ox, oy, 2.5, F.sCreme); if (st > 3) { ui.linie(ox - 6, oy, ox + 6, oy, F.sWeiss); ui.linie(ox, oy - 5, ox, oy + 5, F.sWeiss); } }
    if (t > z.klotz - .05 && t < z.sprung) { const q = g.auge; schrift(ui, '!', q[0] - 4, q[1] - kam - 42 - Math.round(feder((t - z.klotz + .05) / .3) * 4), F.sRot, { gross: 2, kontur: T, dick: 1, fall: 1 }); }
    if (t < z.neigen - .1) { fenster(ui, 6, 211, 168, 44); schrift(ui, this.s.modi, 15, 219, T); let px = 14; this.s.modus.forEach((s, i) => { const b = breite(s) + 10, d = i === modus && t > z.hell - .1; ui.kasten(px, 232, b, 15, T); ui.kasten(px + 1, 233, b - 2, 13, d ? OR : F.sPapier); schrift(ui, s, px + 5, 236, d ? F.sWeiss : T); px += b + 4; }); }
    else this.sprich([this.s.neigen, ...(t > z.klotz - .1 ? [[this.s.klotz, OR]] : [])], t, z.neigen - .1, 34, true);
  }
  /* ---------- 5 Kellermonster ---------- */
  monster(t) {
    const z = this.z, { w, ui, L } = this, da = t >= z.zoom + .12, cx = 90, cy = 122, nah = weich(anteil(t, z.zoom, z.zoom + .5)); w.oy = 0; this.kellerwand();
    const nick = da ? 0 : Math.round(Math.sin(t * 3) * 1), auf = anteil(t, z.monster + .2, z.monster + .32), mi = t > z.miau && t < z.miau + .5, bl = da && t > z.socke + .1 && t < z.socke + .24, q = da ? katzeGross({ augen: bl ? 'zu' : 'auf', pupille: mix(3, 7, nah), miau: mi, schwanz: Math.sin(t * 4) }) : (this.bank.monster ||= katzeGross({ augen: 'auf', pupille: 2 }));
    if (!da) { const wuchs = 1.18 + .16 * weich(anteil(t, z.monster, z.zoom)); w.gross(q, cx + 4, cy + nick, wuchs, (c) => c < EIGEN ? F.schatten : c === F.sAuge2 ? F.sOrange2 : c === F.sAuge ? (auf ? F.sGelb : F.schatten) : c === F.sWeiss ? F.sGelb : c);
      const ex = 18 * wuchs, ey = cy + 1 + nick, mx = cx + 4 - 7 * wuchs; for (const r of [-1, 1]) { const a = mx + r * ex; w.form([[a - r * 16, ey - 17], [a + r * -14, ey - 1 - 9], [a - r * 13, ey - 3], [a + r * 14, ey - 13], [a + r * 14, ey - 20]], F.schatten); if (auf < 1) w.kasten(a - 15, ey - 16, 30, 32 * (1 - auf) + 2, F.schatten); } }
    else w.setze(q, 32, cy - 66);
    L.alles(da ? .55 : .5); L.kreis(cx, 124, 118, da ? 1.3 : .9, .8); if (t > z.zoom - .02) { const r = mix(120, 66, nah); L.kreis(cx - 2 + Math.round(Math.sin(t * 2.4) * 3 * nah), cy - 16 + Math.round(Math.cos(t * 1.7) * 2 * nah), r, mix(1.5, 4, nah), .16); }
    if (t > z.monster + .25 && !da) { const p = anteil(t, z.monster + .25, z.monster + .5); this.balken(this.s.monster, 1, p); } if (da) this.balken(this.s.katze, .12, 1);
    if (mi || (t > z.miau && t < z.miau + .75)) this.blase(120, 129, 'Miau?', { zipfel: 5, richtung: -11 });
    if (t < z.zoom - .35) this.sprich(this.s.erscheint, t, z.monster + .15, 30); else if (t < z.zoom + .45) { fenster(ui, 6, 211, 168, 44); schrift(ui, this.s.zoom, 31, 220, T); schrift(ui, this.s.flucht, 31, 236, F.sGrau2); if (t > z.zoom - .06) { ui.kasten(26, 216, breite(this.s.zoom) + 10, 15, OR); schrift(ui, this.s.zoom, 31, 220, F.sWeiss, { deko: true }); } this.cursor(12 + (takt(t, 4) % 2), 219); } else if (t < z.nur - .1) this.sprich(['…'], t, z.zoom + .5, 30); else this.sprich([this.s.nurKatze, ...(t > z.socke - .1 ? [[this.s.socke, OR]] : [])], t, z.nur - .05, 30, true);
    const e = anteil(t, z.monster, z.monster + .22); if (e < 1) for (let i = 0; i < 16; i++) ui.kasten(i % 2 ? 0 : B * e, i * 20, B * (1 - e), 20, F.sDunkel);
  }
  balken(name, voll, p) { const { ui } = this, x = Math.round(mix(190, 62, auslauf(p))); fenster(ui, x, 180, 112, 27, { linie: false }); if (x < 70) schrift(ui, name, x + 7, 185, T); ui.kasten(x + 7, 196, 96, 6, T); ui.kasten(x + 8, 197, 94, 4, F.sGrau); ui.kasten(x + 8, 197, Math.round(94 * voll), 4, voll > .5 ? F.sRot : F.sGruen); }
  kellerwand() { const { w } = this; if (!this.bank.wand) { const f = new Flaeche(B, H, F.putz1); f.kasten(0, 0, B, H, (x, y) => { const r = Math.floor(y / 26), q = y % 26, m = (x + (r % 2) * 27) % 54, c = zufall(Math.floor((x + (r % 2) * 27) / 54), r, 9); if (q > 23 || m > 51) return F.stein1; if (q < 2 || m < 2) return F.putz3; return c > .7 ? F.putz2 : c > .25 ? F.putz1 : (zufall(x, y) > .94 ? F.stein2 : F.stein3); }); this.bank.wand = f; } w.d.set(this.bank.wand.d); }
  /* ---------- 6 Sicherungskasten ---------- */
  kasten(t) {
    const z = this.z, { w, ui, L } = this, an = anteil(t, z.klack - .06, z.klack), wackel = t > z.klack && t < z.klack + .12 ? 1 : 0; this.kellerwand(); w.setze(kastenGross({ an }), 21 + wackel, 72 + wackel); const kx = 21 + 18 + 42 + 9, hebel = 72 + mix(78, 64, an) + 9; zeiger(w, kx, Math.round(mix(230, hebel, auslauf(anteil(t, z.kasten, z.klack - .08)))) + wackel);
    L.alles(.7); L.kreis(90 + Math.round(Math.sin(t * 2.4) * 3), 132 + Math.round(Math.cos(t * 1.7) * 2), 100, 4, .35); if (t > z.klack) L.alles(3.4); if (t > z.klack - .01) this.stern(136, 64, this.s.klack, (t - z.klack) * 8); this.sprich([this.s.jetzt], t, z.kasten - .15, 40);
  }
  /* ---------- 7 Licht an: Kamera fährt vom Keller nach oben ---------- */
  hausHell(t, kam, mitte, oben) {
    const { w, L } = this, [o, u] = RAUM.wohnen, ku = RAUM.keller[1], tr = RAUM.treppe, kl = RAUM.keller; this.welt(kam); stehlampe(w, 13, u, oben); sofa(w, 20, u); fernseher(w, 96, u, oben, t); w.setze(klotz(), 75, 258 + 8 * 5 - 12); waschmaschine(w, 92, ku); sicherungskasten(w, 142, kl[0] + 34, true); w.setze(katzeKlein({ socke: true, zu: true, schwanz: t * 1.2 }), 93, ku - 34 - 35); setzeFigur(w, { arme: 'hoch', mund: 'froh', augen: 'froh', lampe: 0, hopp: Math.round(Math.abs(Math.sin(t * 9)) * 7) }, 64, ku); w.oy = 0;
    L.alles(.6); L.feld(0, 0, B, o - kam, 1.5); L.feld(0, kl[0] - kam, B, kl[1] - kl[0] + 8, 3.1); L.feld(0, kl[1] + 8 - kam, B, 200, 1.6); if (mitte) L.feld(0, tr[0] - 8 - kam, B, tr[1] - tr[0] + 16, 3); if (oben) { L.feld(0, o - kam, B, u - o + 8, 3); L.kreis(13, o + 26 - kam, 74, 3.9, .8, [o - kam, u + 8 - kam]); L.feld(0, o - 34 - kam, B, 34, 2.4); }
  }
  lichtAn(t) { const z = this.z, p = t - z.licht, kam = Math.round(262 * (1 - weich(anteil(p, .35, 1.25)))), oben = p > .72; this.hausHell(t, kam, p > .5, oben); this.logo('STROM', 'DA!', kam, oben); this.sprich([this.s.wieder], t, z.licht - .1, 34); if (oben && p > 1.1) this.funken(t, [[20, 56, 0], [160, 60, .3], [150, 92, .5], [30, 90, .7]]); }
  /* ---------- 8 Schluss: unter dem Dach kommt der Packzettel herunter, darauf liegen Foto und Schrift in echt (siehe pixelspiel.html) ---------- */
  schluss(t) {
    const z = this.z, { w, ui, L } = this, s = this.s, p = t - z.karte, kam = Math.round(100 * weich(anteil(p, 0, .5))), o = RAUM.wohnen[0] - kam, voll = 260, st = eng(Math.floor(p * 20 + 1) / 10), u = Math.round(mix(o, voll, weich(st))), dy = u - voll; this.hausHell(t, kam, true, true);
    const e = Math.round(mix(H, voll, weich(anteil(p, .3, .6)))), y0 = RAUM.keller[1] + 2; for (let y = e; y < H; y++) for (let x = 0; x < B; x++) { w.d[y * B + x] = this.haus.d[(y0 + y - e) * B + x]; L.d[y * B + x] = y - e < 6 ? 2.6 : 2; }
    for (let x = 0; x < B; x++) { const h = u + 3 - Math.abs(x % 6 - 3); for (let y = o; y <= h && y < H; y++) { w.px(x, y, y === h ? F.sGrau2 : F.sPapier); L.d[y * B + x] = 3.4; } } w.kasten(0, o, B, 2, F.sPapier2);
    // Foto-Rahmen, Figur und Katze laufen auf dem Fenster entlang, Lampe leuchtet auf den Preis
    this.dy = dy; this.trauf = o; schrift(ui, s.karte[0], 9, 48 + dy, LOGO, { gross: 2, kontur: T, dick: 1, fall: 1 }); fenster(ui, 6, 85 + dy, 168, 78, { linie: false }); ui.kasten(8, 87 + dy, 164, 74, F.sWeiss); const lauf = anteil(t, z.preis - .75, z.preis - .08), geht = lauf > 0 && lauf < 1, hx = Math.round(mix(204, 135, lauf)), fu = 211, jubel = t > z.link + .1, huepf = Math.abs(Math.sin((t - z.link) * 7));
    this.strahler = null; if (lauf > 0) { const g = setzeFigur(w, { links: true, geh: geht ? takt(t, 16) % 8 / 8 : undefined, lampe: t > z.preis - .02 ? 1 : 0, augen: jubel ? 'froh' : (t * .5) % 1 < .06 ? 'zu' : 'auf', mund: jubel ? 'froh' : 'zu', arme: jubel ? 'hoch' : 'ruhig', hopp: jubel ? Math.round(huepf * 4) : 0 }, hx, fu); w.setze(katzeKlein({ socke: true, zu: (t * .4 + .5) % 1 < .08, schwanz: t * .8 }), Math.round(mix(218, 148, anteil(t, z.preis - .62, z.preis + .05))), fu - 33); if (t > z.preis - .02) this.strahler = g.lampe; }
    fenster(ui, 6, 211 + dy, 168, 44); if (t < z.link - .06) { let n = Math.floor((t - z.frage) * 32); s.frage2.forEach((q, i) => { if (n > 0) schrift(ui, q.slice(0, n), 15, 219 + i * 15, i ? OR : T); n -= q.length; }); }
    else { const an = t > z.link + .62 && t < z.link + .95 && takt(t, 12) % 2; ui.kasten(26, 216, breite(s.link) + 10, 15, an ? F.sGelb : OR); schrift(ui, s.link, 31, 220, an ? T : F.sWeiss); schrift(ui, s.flucht, 31, 236, F.sGrau2); this.cursor(12 + (takt(t, 4) % 2), 219); }
    for (let y = 0; y < Math.max(0, o); y++) for (let x = 0; x < B; x++) ui.d[y * B + x] = LEER; if (dy < 0) ui.texte = [];
  }
}
