// Wachsmalkreide: ein Kinderbuch. Das Monster unterm Bett hat selbst Angst im Dunkeln und bekommt eine Lampe.

import { W, H, TAU, E, seg, clamp, lerp, gemalt, wuerfel } from '../film.js';
import { papier } from '../bild.js';
import { produkt } from '../produkt.js';

const PAPIER = '#F6F0DF', BLAU = '#2A2C78', ROT = '#D8402F', GELB = '#F5BE2C', ORANGE = '#EE7F2B', GRUEN = '#4E9A4B', BRAUN = '#A0612E', LILA = '#8656C4', HIMMEL = '#6BB4DE', ROSA = '#EFA48F', WEISS = '#FFFDF4';
const w = (d) => new Path2D(d);
const kreis = (x, y, r, r2 = r) => { const p = new Path2D(); p.ellipse(x, y, r, r2, 0, 0, TAU); return p; };
const kasten = (x, y, b, h, r = 8) => { const p = new Path2D(); p.roundRect(x, y, b, h, r); return p; };

/** Papierzähne: kleine Löcher, durch die man das Blatt sieht. */
const zaehne = (dichte, saat) => gemalt(512, 512, (q, b, h) => { const d = q.createImageData(b, h), r = wuerfel(saat), n = Float32Array.from({ length: b * h }, () => r()); for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) { const i = y * b + x, v = (n[i] * 2 + n[y * b + (x + 1) % b] + n[((y + 1) % h) * b + x] + n[((y + 1) % h) * b + (x + 1) % b]) / 5; d.data[i * 4 + 3] = clamp((dichte - v) * 1500, 0, 235); } q.putImageData(d, 0, 0); });

/** Ein Wachsmalstift auf der Fläche q: Flächen aus Strichen, Umrisse doppelt gezogen. */
class Stift {
  constructor(q, r) { this.q = q; this.r = r; }
  voll(p, f, { winkel = .6, abstand = 13, lw = 15, grund = .62, feld = [0, 0, W, H], a = .85 } = {}) {
    const { q, r } = this, [x, y, b, h] = feld, c = Math.cos(winkel), s = Math.sin(winkel), d = Math.hypot(b, h) / 2 + 20, mx = x + b / 2, my = y + h / 2;
    q.save(); q.clip(p); q.fillStyle = q.strokeStyle = f; q.globalAlpha = grund; q.fill(p); q.lineCap = 'round';
    for (let i = -d; i < d; i += abstand) { q.globalAlpha = a * r.von(.45, 1); q.lineWidth = lw * r.von(.6, 1.25); const o = i + r.von(-4, 4), k = r.von(-9, 9); q.beginPath(); q.moveTo(mx - s * o - c * d, my + c * o - s * d); q.quadraticCurveTo(mx - s * (o + k), my + c * (o + k), mx - s * o + c * d, my + c * o + s * d); q.stroke(); }
    q.restore(); return this;
  }
  rand(p, f = BLAU, lw = 8) { const { q, r } = this; q.save(); q.strokeStyle = f; q.lineCap = q.lineJoin = 'round'; for (let i = 0; i < 2; i++) { q.globalAlpha = i ? .7 : .92; q.lineWidth = lw * (i ? .7 : 1); q.save(); q.translate(r.von(-2.4, 2.4), r.von(-2.4, 2.4)); q.stroke(p); q.restore(); } q.restore(); return this; }
  form(p, f, o = {}) { return this.voll(p, f, o).rand(p, o.linie, o.lw2 || 8); }
}

export async function baue(F) {
  await F.schriften({ Kind: 'gochi-hand-400', Buch: 'chewy-400' });
  const { cfg, g, z } = F, P = await produkt(F), L = { s: 'Buch', g: 400 }, N = { s: 'Kind', g: 400 }, kopf = cfg.id === 113;
  const blatt = papier(PAPIER, { saat: 4, staerke: .35 }), loch = zaehne(.33, 5), grob = zaehne(.39, 9);
  const zahn = (q, was = loch) => { q.save(); q.resetTransform(); q.globalCompositeOperation = 'destination-out'; q.fillStyle = q.createPattern(was, 'repeat'); q.fillRect(0, 0, 4000, 4000); q.restore(); };
  /** Zwei leicht verschiedene Zeichnungen, damit das Bild lebt. */
  const zwei = (b, h, tu) => [1, 2].map((k) => gemalt(b, h, (q) => { tu(new Stift(q, wuerfel(k * 31 + cfg.saat)), q); zahn(q); }));

  const zacken = (y, s) => { const r = wuerfel(s); let d = `M-30 ${y}`; for (let x = -10; x < W + 60; x += 34) d += `L${x} ${y + r.von(-26, 20)}`; return d; };
  const wandform = w(`${zacken(596, 3)}V1452H-30Z`), boden = w('M-20 1446Q300 1436 560 1450T1100 1444V1940H-20Z');
  const mondstern = (s, q) => { s.form(kasten(640, 660, 310, 350, 8), '#23286F', { feld: [640, 660, 310, 350], winkel: .2, lw2: 9 }); q.save(); q.clip(kasten(640, 660, 310, 350)); s.form(kreis(812, 838, 104), GELB, { feld: [700, 730, 220, 220], winkel: .9 }); for (const [x, y, a] of [[768, 900, 18], [868, 782, 15], [856, 896, 11]]) s.voll(kreis(x, y, a), ORANGE, { feld: [x - 20, y - 20, 40, 40], lw: 8, abstand: 7 }); for (const x of [782, 842]) { s.form(kreis(x, 824, 15, 18), WEISS, { feld: [x - 18, 800, 36, 44], lw2: 4 }); q.fillStyle = BLAU; q.beginPath(); q.arc(x - 3, 830, 7, 0, TAU); q.fill(); } s.rand(w('M790 868Q812 886 834 866'), BLAU, 6); for (const [x, y] of [[672, 706], [690, 950], [912, 690], [926, 960]]) { const p = new Path2D(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - 1.57, m = i % 2 ? 7 : 17; p.lineTo(x + Math.cos(a) * m, y + Math.sin(a) * m); } p.closePath(); s.voll(p, WEISS, { feld: [x - 20, y - 20, 40, 40], lw: 9, abstand: 6 }); } q.restore(); s.rand(w('M795 660V1010'), BRAUN, 13).rand(kasten(640, 660, 310, 350, 8), BRAUN, 17); };
  const stube = (s, q) => {
    s.voll(wandform, '#F3CF7C', { feld: [0, 560, W, 900], winkel: .32, abstand: 21, lw: 25, grund: .5 });
    for (let i = 0; i < 26; i++) { const x = 40 + (i * 173) % 1010, y = 640 + (i * 97) % 760; s.voll(kreis(x, y, 9), '#EFA94A', { feld: [x - 10, y - 10, 20, 20], lw: 7, abstand: 5 }); }
    s.voll(boden, '#CD8A4C', { feld: [0, 1430, W, 500], winkel: .04, abstand: 20, lw: 24 }); for (const y of [1530, 1650, 1790]) s.rand(w(`M-20 ${y}Q400 ${y + 12} 1100 ${y - 6}`), BRAUN, 6); s.rand(w('M-20 1446Q300 1436 560 1450T1100 1444'), BLAU, 9);
    s.form(kreis(540, 1680, 430, 112), GRUEN, { feld: [100, 1560, 880, 240], winkel: .1 }).form(kreis(540, 1680, 300, 72), GELB, { feld: [230, 1600, 620, 160], winkel: 2.9 }).form(kreis(540, 1680, 150, 32), ROT, { feld: [380, 1640, 320, 80] });
    s.form(kasten(116, 690, 260, 200, 4), WEISS, { feld: [116, 690, 260, 200], lw2: 11, linie: ROT }).form(kreis(186, 756, 30), GELB, { feld: [150, 720, 74, 74], lw2: 5, lw: 9, abstand: 8 }).voll(w('M124 850Q190 800 250 846T372 838V884H124Z'), GRUEN, { feld: [116, 800, 260, 90], lw: 10, abstand: 9 }).form(w('M270 846V800L304 768L338 800V846Z'), ROT, { feld: [268, 766, 72, 82], lw2: 5, lw: 9, abstand: 8 });
    mondstern(s, q);
    s.form(kasten(66, 940, 62, 510, 24), BRAUN, { feld: [60, 940, 74, 510], winkel: 1.4 }).form(kasten(936, 1090, 54, 360, 22), BRAUN, { feld: [930, 1090, 66, 360], winkel: 1.4 });
    s.form(kasten(124, 1330, 820, 128, 4), '#171433', { feld: [124, 1330, 820, 128], winkel: .1, grund: .97, lw2: 5 });
    s.form(kasten(120, 1220, 826, 86, 20), WEISS, { feld: [120, 1220, 826, 86], winkel: 1.5 }).form(kasten(112, 1296, 840, 46, 8), BRAUN, { feld: [112, 1296, 840, 46], winkel: .04 }).form(w('M142 1226q-14-104 40-110l150 6q50 8 34 108Z'), '#BFE0F0', { feld: [130, 1110, 250, 120] });
    s.form(kreis(906, 1566, 58), HIMMEL, { feld: [840, 1500, 130, 130] }).form(w('M850 1560Q906 1530 964 1560L962 1582Q906 1552 850 1584Z'), ROT, { feld: [846, 1530, 120, 60], lw2: 5 }); s.form(kasten(66, 1570, 84, 84, 6), GELB, { feld: [66, 1570, 84, 84] }).form(kasten(96, 1488, 80, 80, 6), HIMMEL, { feld: [96, 1488, 80, 80] });
  };
  const decke = (s) => { s.form(w('M330 1226Q340 1128 470 1146Q700 1108 880 1150Q960 1160 950 1320Q700 1350 520 1322Q400 1344 322 1312Z'), ROT, { feld: [320, 1110, 640, 240], winkel: .7 }); for (let i = 0; i < 11; i++) { const x = 400 + (i * 137) % 500, y = 1180 + (i * 61) % 120; s.voll(kreis(x, y, 15), WEISS, { feld: [x - 16, y - 16, 32, 32], lw: 8, abstand: 6 }); } };
  const tag = zwei(W, H, stube);
  // Nacht: dieselbe Zeichnung, mit Blau übermalt; Fenster und Bodenrand bleiben erkennbar
  const nacht = tag.map((b, k) => gemalt(W, H, (q) => { const s = new Stift(q, wuerfel(k + 71)), alles = w(`${zacken(596, 3)}V1940H-30Z`); q.drawImage(b, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(30,34,128,.7)'; q.fillRect(0, 0, W, H); q.globalCompositeOperation = 'source-over'; const dicht = gemalt(W, H, (u) => { new Stift(u, wuerfel(k + 7)).voll(alles, '#23256B', { winkel: .32, abstand: 24, lw: 19, grund: .12, a: .6, feld: [0, 560, W, 1370] }); zahn(u, grob); }); q.drawImage(dicht, 0, 0); const f = gemalt(W, H, (u) => { mondstern(new Stift(u, wuerfel(k + 3)), u); zahn(u); }); q.drawImage(f, 0, 0); void s; }));
  const bettdecke = zwei(W, H, decke), deckenacht = bettdecke.map((b) => gemalt(W, H, (q) => { q.drawImage(b, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(34,30,110,.6)'; q.fillRect(0, 0, W, H); }));
  // Kind: im Bett, sitzend. Ursprung ist die Halsmitte.
  const kind = zwei(420, 460, (s, q) => { q.translate(210, 250); s.form(w('M-86 190Q-96 40 0 26Q96 40 86 190Z'), HIMMEL, { feld: [-100, 20, 200, 180] }); for (const y of [70, 116, 162]) s.rand(w(`M-80 ${y}Q0 ${y + 16} 80 ${y}`), WEISS, 9); s.form(kreis(0, -70, 98, 94), '#F8CFA6', { feld: [-110, -170, 220, 200], winkel: 1.1 }); s.form(w('M-104 -58Q-124 -196 0 -190Q124 -196 104 -58Q86 -124 40 -132Q-20 -112 -70 -128Q-92 -104 -104 -58Z'), BRAUN, { feld: [-120, -200, 240, 150], winkel: 1.3 }); for (const x of [-58, 58]) s.voll(kreis(x, -46, 17), ROSA, { feld: [x - 20, -66, 40, 40], lw: 8, abstand: 6 }); });
  // Monster: zottig, mit Hörnern. Ursprung ist die Bauchmitte.
  const fell = (r, bx, by, n, l) => { const p = new Path2D(); for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * TAU - 1.57, m = i % 2 ? 1 : 1 + l * r.von(.6, 1.2), x = Math.cos(a) * bx * m, y = Math.sin(a) * by * m; if (i) p.lineTo(x, y); else p.moveTo(x, y); } p.closePath(); return p; };
  const monster = zwei(560, 620, (s, q) => { q.translate(280, 330); for (const x of [-92, 92]) s.form(kreis(x, 232, 62, 30), LILA, { feld: [x - 70, 200, 140, 64] }); for (const k of [-1, 1]) s.form(w(`M${k * 72} -196Q${k * 70} -270 ${k * 130} -296Q${k * 128} -232 ${k * 122} -160Z`), GELB, { feld: [-150, -300, 300, 150] }); s.form(fell(s.r, 176, 222, 34, .1), LILA, { feld: [-210, -260, 420, 520], winkel: 1.2, abstand: 11 }); s.voll(kreis(0, 92, 104, 116), '#C9A6EC', { feld: [-110, -30, 220, 250], winkel: 1.9 }); for (const [x, y] of [[-128, -30], [134, 10], [-130, 100], [128, 130]]) s.rand(w(`M${x - 14} ${y}l14 24 14-24`), '#5B3496', 7); });
  const wiese = zwei(W, 420, (s) => { s.form(w('M-30 130Q200 40 460 110T940 60Q1040 60 1110 100V460H-30Z'), GRUEN, { feld: [0, 30, W, 400], winkel: 1.5, abstand: 17, lw: 20 }); for (const [x, y, f] of [[110, 170, ROT], [300, 240, GELB], [520, 180, WEISS], [730, 250, ROT], [930, 160, GELB], [640, 340, WEISS], [190, 340, ORANGE]]) { s.rand(w(`M${x} ${y + 20}q8 40-4 74`), BLAU, 6); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; s.form(kreis(x + Math.cos(a) * 20, y + Math.sin(a) * 20, 14), f, { feld: [x - 40, y - 40, 80, 80], lw: 7, abstand: 6, lw2: 4 }); } s.form(kreis(x, y, 11), f === GELB ? ORANGE : GELB, { feld: [x - 14, y - 14, 28, 28], lw: 6, abstand: 5, lw2: 4 }); } });
  const arm = (x0, y0, x1, y1, b, f, dick) => { g.save(); g.lineCap = 'round'; g.strokeStyle = BLAU; g.lineWidth = dick + 13; const mx = (x0 + x1) / 2 + b, my = (y0 + y1) / 2 + Math.abs(b) * .5; for (const [c, l] of [[BLAU, dick + 13], [f, dick]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke(); } g.restore(); };
  const auge = (x, y, r0, bx, by, zu) => { g.save(); g.lineCap = 'round'; g.strokeStyle = BLAU; g.lineWidth = r0 * .2; if (zu) { g.beginPath(); g.arc(x, y - r0 * .3, r0 * .8, .4, Math.PI - .4); g.stroke(); } else { g.fillStyle = WEISS; g.beginPath(); g.ellipse(x, y, r0 * .88, r0, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = BLAU; g.beginPath(); g.arc(x + bx * r0 * .4, y + by * r0 * .4, r0 * .42, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + bx * r0 * .4 - r0 * .14, y + by * r0 * .4 - r0 * .16, r0 * .13, 0, TAU); g.fill(); } g.restore(); };
  const mund = (d, f, lw = 8) => { g.save(); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = BLAU; g.lineWidth = lw; const p = w(d); if (f) { g.fillStyle = f; g.fill(p); } g.stroke(p); g.restore(); };

  const hook = F.satz(cfg.hook, 150, 850, 300, L), lage = F.satz(cfg.lage, 138, 850, 300, L), da = F.satz(cfg.da, 138, 850, 300, L), an = z.eins + .8, zoomZiel = kopf ? [470, 1190] : [600, 1290];
  const pb = kopf ? 300 : P.passt(300, 560), ph = pb * P.v, endb = P.passt(kopf ? 540 : 420, 560), endh = endb * P.v;
  const papierkorn = gemalt(512, 512, (q) => { q.fillStyle = PAPIER; q.fillRect(0, 0, 512, 512); q.globalCompositeOperation = 'destination-in'; q.drawImage(loch, 0, 0); });
  const aufkleber = (b) => { const u = P.umrissPfad(b), h = b * P.v; return gemalt(b + 80, h + 80, (q) => { q.translate(40, 40); q.lineJoin = 'round'; q.strokeStyle = 'rgba(40,30,60,.22)'; q.lineWidth = 34; q.save(); q.translate(5, 9); q.stroke(u); q.restore(); q.strokeStyle = WEISS; q.lineWidth = 30; q.stroke(u); q.fillStyle = WEISS; q.fill(u); P.zeig(b / 2, h / 2, b, { ziel: q }); }); };
  const klebt = aufkleber(pb), gross = aufkleber(endb);
  F.klang(0, 'wind', .3); F.klang(.9, 'klack', .3); F.klang(z.lage + .05, 'plopp', .9); F.klang(z.lage + .6, 'klack', .5); F.klang(z.lage + .85, 'klack', .4); F.klang(z.lage + 1.1, 'klack', .5); F.klang(z.eins + .15, 'whoosh', .5); F.klang(an, 'schalter', 1); F.klang(an + .05, 'schimmer', .9); cfg.fakten.slice(0, 3).forEach((_, i) => F.klang(z.zwei + .15 + i * .5, 'stift', .7)); F.klang(z.ende - .15, 'papier', 1); F.klang(z.ende + .5, 'glanz', .5);

  const wort = (o, p, f = BLAU) => { if (p <= 0) return; F.absatz(o.zl, 58, 284 + o.px * .8, o.px, 860, { ...L, f, p, zeile: 1.04, wort: (q) => ({ mass: E.rueck(q), a: clamp(q * 3), dreh: .1 * (1 - q) }) }); };
  const tierchen = (t, x, y, s, k, froh, blickx, blicky) => { // Monster samt Armen und Gesicht
    const zitter = froh ? 0 : 5 * Math.sin(t * 58), atmen = 1 + .018 * Math.sin(t * 4); g.save(); g.translate(x + zitter, y); g.scale(s, s * atmen); const winkt = froh ? 40 * Math.sin(t * 9) : 0;
    arm(-150, 30, froh ? -262 : -70, froh ? -120 + winkt : 34, froh ? -30 : -70, LILA, 44); g.drawImage(monster[k], -280, -330); arm(150, 30, froh ? 262 : 70, froh ? -110 - winkt : 40, froh ? 30 : 70, LILA, 44);
    const zu = (t % 2.6) > 2.46; auge(-58, -92, 50, blickx, blicky, zu); auge(58, -92, 50, blickx, blicky, zu); if (froh) mund('M-66 -14Q0 62 66 -14Z', '#B02A3A'); else { mund('M-46 14q12-20 23 0t23 0 23 0 23 0'); g.save(); g.fillStyle = HIMMEL; g.strokeStyle = BLAU; g.lineWidth = 5; const f = (t * 1.3) % 1, p = w('M0 0q-17 26 0 36 17-10 0-36Z'); g.translate(140, -190 + f * 80); g.globalAlpha = 1 - f; g.fill(p); g.stroke(p); g.restore(); }
    if (froh) { g.fillStyle = WEISS; for (const q of [-26, 4]) { g.beginPath(); g.moveTo(q, -5); g.lineTo(q + 22, -5); g.lineTo(q + 11, 16); g.fill(); } } g.restore();
  };
  const kindchen = (t, x, y, s, k, froh, bx, by) => { g.save(); g.translate(x, y); g.scale(s, s); g.drawImage(kind[k], -210, -250); const zu = (t % 3.1) > 2.96; auge(-38, -66, 21, bx, by, zu); auge(38, -66, 21, bx, by, zu); mund(froh ? 'M-30 -30Q0 14 30 -30Z' : 'M-9 -14a9 11 0 1 0 18 0a9 11 0 1 0 -18 0', froh ? '#B02A3A' : '#B02A3A', 5); g.restore(); };
  /** Ausschnitt mit ausgefransten Rändern: Lichtkegel und ein Kreis um das Monster. */
  const kegel = (x, y, a, p, k) => { const r = wuerfel(k + 40), d = new Path2D(), n = 26; d.moveTo(x, y); for (let i = 0; i <= n; i++) { const q = a - .42 + .84 * i / n; d.lineTo(x + Math.cos(q) * 1500 * p * r.von(.96, 1.04), y + Math.sin(q) * 1500 * p); } d.closePath(); const o = new Path2D(); for (let i = 0; i < 40; i++) { const q = i / 40 * TAU, m = 330 * p * (i % 2 ? .93 : 1.05); o.lineTo(x + 110 + Math.cos(q) * m, y + 110 + Math.sin(q) * m); } o.closePath(); d.addPath(o); g.clip(d); };
  /** Lichtstrahlen aus gelben Strichen. */
  const strahl = (x, y, a0, breit, lang, k) => { const r = wuerfel(k + 11); g.save(); g.lineCap = 'round'; for (let i = 0; i < 44; i++) { const q = a0 + (i / 43 * 2 - 1) * breit, s0 = 60 + r() * 60, s1 = lang * r.von(.5, 1); g.strokeStyle = i % 3 ? '#FFE27A' : GELB; g.globalAlpha = r.von(.5, .95); g.lineWidth = r.von(9, 20); g.beginPath(); g.moveTo(x + Math.cos(q) * s0, y + Math.sin(q) * s0); g.lineTo(x + Math.cos(q) * s1, y + Math.sin(q) * s1); g.stroke(); } g.restore(); };
  const wellen = (t, a, k) => { const r = wuerfel(k + 5), f = [HIMMEL, '#E76FA8', GRUEN, LILA, ORANGE, '#3E7FD0']; g.save(); g.lineCap = 'round'; for (let i = 0; i < 17; i++) { g.strokeStyle = f[(i + Math.floor(t * 1.4)) % f.length]; g.globalAlpha = .82 * a; g.lineWidth = r.von(9, 15); g.beginPath(); for (let n = 0; n <= 40; n++) { const x = -20 + n * 28, y = 630 + i * 42 + 16 * Math.sin(n * .42 + i * 1.3 + t * 2.4); if (n) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); } g.restore(); };

  return (t) => {
    const k = Math.floor(t * 5) % 2, um = E.beide(seg(t, z.ende - .25, z.ende + .35)); g.drawImage(blatt, 0, 0);
    if (um < 1) {
      const raus = E.rueck(seg(t, z.lage, z.lage + .5)), licht = E.aus(seg(t, an, an + .6)), froh = t >= an, vor = E.beide(seg(t, z.zwei - .2, z.zwei + .6)), s = lerp(lerp(1, 1.13, E.sanft(seg(t, 0, z.lage))) - .13 * E.beide(seg(t, z.lage, z.lage + .5)), kopf ? 1.42 : 1.3, vor), cx = lerp(540, zoomZiel[0], vor), cy = lerp(1370, zoomZiel[1], vor), nach = lerp(1370, 1110, vor);
      g.save(); g.beginPath(); g.rect(0, lerp(540, 596, vor), W, H); g.clip(); g.translate(lerp(540, 500, vor), nach); g.scale(s, s); g.translate(-cx, -cy);
      const mx = kopf ? 590 : 478, my0 = 1440, lx = kopf ? mx - 130 : 872, ly = kopf ? my0 - 172 : 1130, wk = -2.62 + .34 * Math.sin((t - an) * 1.15);
      g.drawImage(nacht[k], 0, 0); if (licht > 0) { g.save(); if (kopf) kegel(lx, ly, wk, licht, k); else if (licht < 1) { const p = new Path2D(), r = wuerfel(k + 40); for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, m = licht * 1500 * (i % 2 ? .93 : 1.04) * r.von(.97, 1.03); p.lineTo(lx + Math.cos(a) * m, ly + Math.sin(a) * m); } p.closePath(); g.clip(p); } g.drawImage(tag[k], 0, 0); if (!kopf) wellen(t, .95, k); g.restore(); }
      if (kopf && licht > 0) { g.save(); g.globalCompositeOperation = 'soft-light'; strahl(lx, ly, wk, .4, 1300 * licht, k); g.restore(); }
      const auf = E.aus(seg(t, z.lage + .1, z.lage + .5)); kindchen(t, 262, lerp(1188, 1136, auf), 1, k, froh, froh ? .7 : t < z.lage ? .6 : .9, froh ? .3 : .8); g.drawImage((licht > .5 ? bettdecke : deckenacht)[k], 0, 0);
      if (raus < .02) { const zu = (t % 1.5) > 1.3 && t > 1; for (const x of [492, 594]) auge(x, 1396, 45, Math.sin(t * 2.2), -.2, zu); } else { const hop = froh ? -Math.abs(Math.sin((t - an) * 6)) * 24 * Math.exp(-(t - an) * .7) : 0; if (!kopf && t >= z.eins) { const q = E.aus(seg(t, z.eins + .1, z.eins + .6)); g.save(); g.translate(lerp(262, 872, q), lerp(1000, 1640 - ph / 2, q) - 200 * Math.sin(q * Math.PI)); g.scale(lerp(.3, 1, q), lerp(.3, 1, q)); g.drawImage(klebt, -pb / 2 - 40, -ph / 2 - 40); g.restore(); }
        const my = lerp(1420, my0, raus) + hop; tierchen(t, mx, my, lerp(.35, kopf ? .92 : .9, raus), k, froh, froh ? -.3 : -.5 + .4 * Math.sin(t * 3), froh ? -.3 : -.5);
        if (kopf && t >= z.eins) { const q = E.aus(seg(t, z.eins + .1, z.eins + .65)); g.save(); g.translate(lerp(300, mx - 22, q), lerp(1040, my - 262, q) - 150 * Math.sin(q * Math.PI)); g.rotate((1 - q) * -1.2 - .05); g.scale(lerp(.3, 1, q), lerp(.3, 1, q)); P.zeig(0, 0, pb); g.restore(); } }
      g.restore();
      g.drawImage(blatt, 0, 0, W, 540, 0, 0, W, 540); { const q = w(`${zacken(lerp(596, 652, vor) - 26, 3)}V500H-30Z`); g.save(); g.clip(q); g.drawImage(blatt, 0, 0); g.restore(); }
      if (t < z.lage) wort(hook, 1); else if (t < z.eins) wort(lage, seg(t, z.lage, z.lage + .5)); else if (t < z.zwei) wort(da, seg(t, an, an + .4), ROT);
      else cfg.fakten.slice(0, 3).forEach((f, i) => { const ab = z.zwei + .15 + i * .5, q = seg(t, ab, ab + .35); if (q <= 0) return; const px = F.passend(f, 88, 770, N), y = 350 + i * 98; g.save(); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = [ROT, GRUEN, ORANGE][i]; g.lineWidth = 15; g.setLineDash([120, 200]); g.lineDashOffset = 120 * (1 - q); g.stroke(w(`M64 ${y - 32}l22 26 38-56`)); g.restore(); F.absatz([f], 146, y, px, 800, { ...N, f: BLAU, p: q }); });
      g.fillStyle = g.createPattern(papierkorn, 'repeat'); g.fillRect(40, 262, 900, 330);
    }
    if (um > 0) { // umblättern
      const x = (1 - um) * W; g.save(); g.translate(x, 0); g.shadowColor = 'rgba(40,24,10,.5)'; g.shadowBlur = 50; g.fillStyle = PAPIER; g.fillRect(0, 0, W, H); g.shadowColor = 'transparent'; g.drawImage(blatt, 0, 0);
      const nl = F.zeilen(cfg.ende.name, 72, 850, L).length, cy = 640 - (nl - 1) * 36, e = E.rueck(seg(t, z.ende + .15, z.ende + .6)); g.drawImage(wiese[k], 0, 1530); g.save(); strahl(300, cy, -1.57, Math.PI, 520 * clamp(um * 1.2), k + 3); g.restore();
      tierchen(t, 760, cy + 130, .62, k, true, -.8, -.2); g.save(); g.translate(kopf ? 330 : 300, cy); g.rotate(-.05 + .02 * Math.sin(t * 3)); g.scale(e, e); g.drawImage(gross, -endb / 2 - 40, -endh / 2 - 40); g.restore();
      g.fillStyle = g.createPattern(papierkorn, 'repeat'); F.tafel(t, { ab: z.ende + .35, x: 58, y: 1094, u: 1508, name: { ...L, px: 72, f: BLAU }, preis: { ...L, px: 196, f: ROT }, knopf: { ...L, px: 60, f: WEISS, h: 108, zeichne: (q, x0, y0, b, h) => { const s = new Stift(q, wuerfel(k + 21)); s.form(kasten(x0, y0, b, h, 26), BLAU, { feld: [x0, y0, b, h], winkel: .3, grund: .85 }); } }, versand: { ...N, px: 48, f: BLAU } }); g.fillRect(40, 1010, 860, 230); g.restore();
    }
    F.kennung({ ...N, px: 36, r: 16, voll: [BLAU, WEISS], leer: [PAPIER, BLAU, BLAU], linie: 5 });
  };
}
