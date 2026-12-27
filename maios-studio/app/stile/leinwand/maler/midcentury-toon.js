// Lehrfilm von 1955: Sonnenstrahlen in Oliv, ein höflicher Herr mit Fliege, eine Hand mit rotem Ärmel und drei Schritte.

import { W, H, E, seg, clamp, lerp, TAU, gemalt } from '../film.js';
import { Kasten } from '../kasten.js';
import { koernung } from '../bild.js';
import { produkt } from '../produkt.js';

const TINTE = '#2A211C', CREME = '#F8F0DA', ROT = '#E2553A', PETROL = '#1F847F', SENF = '#EDB545';
const GRUENDE = [['#A8B45A', '#BBC673'], ['#3E9C95', '#55AEA5'], ['#E8A93F', '#F1BC5E'], ['#DE6A4B', '#E78063']];

export async function baue(F) {
  await F.schriften({ Schwung: 'shrikhand-400', Klar: ['josefin-sans-600', '600'] });
  const { cfg, g, z } = F, P = await produkt(F), SW = { s: 'Schwung', g: 400 }, KL = { s: 'Klar', g: 600 }, K = new Kasten(F, g, { umriss: [TINTE, 9], schatten: .1, licht: .12, weite: 14, farbe: (f) => ({ '#1D2026': TINTE, '#C8452B': ROT, '#2F6DA8': PETROL, '#FFFFFF': CREME, '#EDBB96': '#F3C7A0' })[f] || f });
  const pb = P.passt(560, 560), ph = pb * P.v, form = P.umrissPfad(pb), start = (F.saat + cfg.id) % 4;
  const toon = gemalt(pb + 40, ph + 40, (q) => { q.translate(20, 20); q.drawImage(P.stufen(pb, ['#3B302B', PETROL, '#F3E6C6'], { grenzen: [.33, .66], weich: 2.4, ton: { ausgleich: .55, relief: .3 } }), 0, 0, pb, ph); q.drawImage(P.tusche(pb, { farbe: TINTE, sigma: 1.7 }), 0, 0, pb, ph); q.lineJoin = 'round'; q.strokeStyle = TINTE; q.lineWidth = 11; q.stroke(form); });
  const film = gemalt(W, H, (q) => { koernung(q, W, H, .09, 5); const v = q.createRadialGradient(W / 2, H / 2, 620, W / 2, H / 2, 1240); v.addColorStop(0, 'rgba(60,30,10,0)'); v.addColorStop(1, 'rgba(60,30,10,.28)'); q.fillStyle = v; q.fillRect(0, 0, W, H); });
  const je = (z.zwei - z.eins) / 3, hook = F.satz(cfg.hook, 128, 720, 420, { ...SW, zeile: 1.12 }), oben = 1066 - (F.zeilen(cfg.ende.name, 54, 740, KL).length - 1) * 56;

  const sonne = (nr, x, y, t) => { const [a, b] = GRUENDE[(nr + start) % 4]; g.fillStyle = a; g.fillRect(0, 0, W, H); g.fillStyle = b; g.beginPath(); for (let i = 0; i < 16; i++) { const w = i / 16 * TAU + t * .07; g.moveTo(x, y); g.lineTo(x + Math.cos(w) * 2200, y + Math.sin(w) * 2200); g.lineTo(x + Math.cos(w + .19) * 2200, y + Math.sin(w + .19) * 2200); } g.fill(); };
  /** Hand mit rotem Ärmel, Fingerspitze bei (x, y), zeigt nach unten. */
  const hand = (x, y, s, dreh, u = 0) => K.bei(x, y, () => {
    g.strokeStyle = TINTE; g.lineCap = 'round'; const arm = new Path2D(`M70 -250C${110 + 14 * Math.sin(u * 2)} -420 260 -540 700 -${690 + 20 * Math.sin(u * 1.6)}S1300 -960 1500 -1000`); g.lineWidth = 168; g.stroke(arm); g.strokeStyle = ROT; g.lineWidth = 150; g.stroke(arm); g.strokeStyle = 'rgba(80,10,0,.22)'; g.lineWidth = 9; g.stroke(new Path2D('M150 -330q50 26 40 80M250 -470q30 30 26 70'));
    K.form('M-6 -262L132 -286L150 -214L8 -186Z', 'weiss');
    K.form('M-24 -150C-34 -196 10 -214 60 -214C124 -214 140 -160 128 -118C124 -92 108 -84 94 -92C92 -70 68 -66 58 -80C52 -60 28 -60 20 -78L20 -26C20 8 -22 8 -22 -24Z', 'haut', { weite: 8 });
    K.linie('M20 -78C18 -96 20 -110 28 -120M58 -80C54 -96 56 -110 62 -120M94 -92C92 -104 94 -116 100 -124', TINTE, 7); K.form('M-22 -128C-52 -132 -74 -112 -78 -88C-80 -70 -58 -64 -50 -80C-44 -92 -34 -98 -22 -98Z', 'haut', { weite: 5 }); K.linie('M-10 -8Q0 -16 10 -8', TINTE, 5);
  }, { mass: s, dreh });
  const herr = (x, y, s, t, laune) => K.bei(x, y, () => { K.kopf({ frisur: 'scheitel', haar: '#5A3A25', kleid: 'blau', kragen: 'fliege', schlips: 'rot', bart: 'schnurr' }, t); if (laune < 0) { K.linie('M-66 -52Q-40 -44 -20 -30M66 -52Q40 -44 20 -30', TINTE, 10); for (let i = 0; i < 3; i++) { const p = (t * .8 + i / 3) % 1; g.save(); g.translate(128 + i * 12, -60 + p * 120); g.globalAlpha = 1 - p; K.form('M0 -16C12 4 12 18 0 18C-12 18 -12 4 0 -16Z', '#9CD3DE', { flach: true }); g.restore(); } } }, { mass: s, dreh: Math.sin(t * 2.2) * .035 });
  const stern = (x, y, r, f, dreh, n = 14) => { g.save(); g.translate(x, y); g.rotate(dreh); g.beginPath(); for (let i = 0; i < n * 2; i++) { const w = i / n * Math.PI, q = i % 2 ? r * .8 : r; g.lineTo(Math.cos(w) * q, Math.sin(w) * q); } g.closePath(); g.fillStyle = f; g.fill(); g.strokeStyle = TINTE; g.lineWidth = 8; g.lineJoin = 'round'; g.stroke(); g.restore(); };
  const schild = (x, y, b, h, f = CREME, r = 60) => { const p = new Path2D(); p.moveTo(x + r, y); p.quadraticCurveTo(x + b / 2, y - 22, x + b - r, y); p.quadraticCurveTo(x + b, y, x + b, y + r); p.quadraticCurveTo(x + b + 16, y + h / 2, x + b, y + h - r); p.quadraticCurveTo(x + b, y + h, x + b - r, y + h); p.quadraticCurveTo(x + b / 2, y + h + 22, x + r, y + h); p.quadraticCurveTo(x, y + h, x, y + h - r); p.quadraticCurveTo(x - 16, y + h / 2, x, y + r); p.quadraticCurveTo(x, y, x + r, y); g.save(); g.translate(12, 14); g.fillStyle = 'rgba(42,33,28,.32)'; g.fill(p); g.restore(); g.fillStyle = f; g.fill(p); g.strokeStyle = TINTE; g.lineWidth = 9; g.stroke(p); };
  const tisch = (y, f = CREME) => { g.fillStyle = f; g.beginPath(); g.ellipse(491, y + 26, 400, 66, 0, 0, TAU); g.fill(); g.strokeStyle = TINTE; g.lineWidth = 9; g.stroke(); };
  F.klang(0, 'glanz', .5); F.klang(z.lage, 'wisch', .5); F.klang(z.lage + .3, 'fall', .5); for (let i = 0; i < 3; i++) { F.klang(z.eins + i * je, 'gloeckchen', .8); F.klang(z.eins + i * je + .62, 'druecken', .8); } F.klang(z.zwei, 'whoosh', .5); F.klang(z.zwei + .2, 'schimmer', .5); cfg.fakten.slice(0, 3).forEach((_, i) => F.klang(z.zwei + .4 + i * .55, 'plopp', .7)); F.klang(z.ende, 'wisch', .6); F.klang(z.ende + .5, 'gloeckchen', .7);

  return (t) => {
    const zu = Math.max(...[z.lage, z.eins, z.zwei, z.ende].map((ab) => (t < ab ? seg(t, ab - .2, ab) : 1 - seg(t, ab, ab + .24))));
    if (t < z.lage) {
      sonne(0, 491, 1180, t); herr(491, lerp(1330, 1290, E.feder(seg(t, .1, .8))), 1.5, t, 1);
      schild(66, 300, 830, 170 + hook.zl.length * hook.px * 1.12); F.text('Ein kleiner Lehrfilm', 481, 376, 44, { ...KL, an: 'm', f: PETROL }); g.fillStyle = ROT; g.fillRect(341, 398, 280, 6); hook.zl.forEach((s, i) => F.text(s, 481, 424 + hook.px * .86 + i * hook.px * 1.12, hook.px, { ...SW, an: 'm', f: TINTE }));
    } else if (t < z.eins) {
      sonne(3, 491, 1080, t); herr(491, 1210, 1.75, t, -1); const s = F.satz(cfg.akte[1], 100, 720, 250, { ...SW, zeile: 1.12 }), h = s.zl.length * s.px * 1.12 + 90, p = E.feder(seg(t, z.lage + .1, z.lage + .6)); g.save(); g.translate(481, 330 + h / 2); g.scale(p, p); g.translate(-481, -330 - h / 2); schild(66, 330, 830, h); s.zl.forEach((q, i) => F.text(q, 481, 330 + 38 + s.px * .86 + i * s.px * 1.12, s.px, { ...SW, an: 'm', f: TINTE })); g.restore();
    } else if (t < z.zwei) {
      const nr = Math.min(2, Math.floor((t - z.eins) / je)), ab = z.eins + nr * je, u = t - ab, k = Math.min(1, 520 / ph); sonne([1, 2, 0][nr], 491, 980, t); tisch(1230);
      const druck = E.beide(seg(u, .3, .6)) * (1 - E.beide(seg(u, 1, 1.3))), wipp = 1 - .035 * Math.max(0, Math.sin(seg(u, .6, .82) * Math.PI)); const fuss = 1240;
      g.save(); g.translate(491, fuss); g.scale(k * (2 - wipp), k * wipp); g.drawImage(toon, -pb / 2 - 20, -ph - 20, pb + 40, ph + 40); g.restore();
      const teil = cfg.teile[nr % cfg.teile.length] || [60, 30], zx = 491 + (teil[0] / 100 - .5) * pb * k, zy = fuss - ph * k * (1 - teil[1] / 100); if (druck > 0 && u > .5) { g.strokeStyle = ROT; g.lineWidth = 9; for (let i = 0; i < 2; i++) { const q = clamp((u - .6) * 1.7 - i * .25); if (q > 0 && q < 1) { g.globalAlpha = 1 - q; g.beginPath(); g.ellipse(zx, zy, 40 + q * 110, (40 + q * 110) * .8, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; } } }
      hand(lerp(900, zx, druck), lerp(560, zy, druck), .92, lerp(-.35, .06, druck), t);
      const p = E.feder(seg(u, .02, .5)), s = F.satz(cfg.schritte[nr], 78, 620, 190, { ...KL, zeile: 1.12 }); schild(180, 316, 726, 196); s.zl.forEach((q, i) => F.text(q, 268, 316 + 98 + s.px * .3 + (i - (s.zl.length - 1) / 2) * s.px * 1.12, s.px, { ...KL, f: TINTE })); g.save(); g.translate(150, 414); g.scale(p, p); stern(0, 0, 118, ROT, t * .3); F.text(String(nr + 1), 0, 52, 146, { ...SW, an: 'm', f: CREME, k: [TINTE, 10] }); g.restore();
      for (let i = 0; i < 3; i++) { g.fillStyle = i <= nr ? TINTE : 'rgba(42,33,28,.25)'; g.beginPath(); g.arc(431 + i * 50, 1400, 13, 0, TAU); g.fill(); }
    } else if (t < z.ende) {
      sonne(1, 491, 860, t); const b = Math.min(P.passt(600, 620), pb * 1.15), p = E.feder(seg(t, z.zwei, z.zwei + .6)); g.fillStyle = CREME; g.beginPath(); g.arc(491, 760, 372, 0, TAU); g.fill(); g.strokeStyle = TINTE; g.lineWidth = 9; g.stroke(); g.save(); g.translate(491, 760); g.rotate(.03 * Math.sin(t * 2)); g.scale(p, p); P.zeig(0, 0, b); g.restore();
      const f = cfg.fakten.slice(0, 3), px = Math.min(...f.map((s) => F.passend(s, 56, 640, KL))); schild(66, 1150, 830, 350); f.forEach((s, i) => { const q = E.feder(seg(t, z.zwei + .4 + i * .55, z.zwei + .85 + i * .55)); if (q <= 0) return; const y = 1238 + i * 96; g.save(); g.translate(142, y - 16); g.scale(q, q); stern(0, 0, 36, [ROT, PETROL, SENF][i], .2, 10); K.linie([[-14, 2], [-4, 13], [16, -12]], CREME, 9); g.restore(); F.text(s, 204, y, px, { ...KL, f: TINTE, a: clamp(q) }); });
    } else {
      sonne(2, 491, 640, t); const rr = Math.min(360, (oben - 290) / 2), k = Math.min(1.1, rr * 1.64 / ph, rr * 1.88 / pb), my = oben - rr - 30, p = E.wucht(seg(t, z.ende, z.ende + .5)); g.fillStyle = CREME; g.beginPath(); g.arc(491, my, rr * p, 0, TAU); g.fill(); g.strokeStyle = TINTE; g.lineWidth = 9; g.stroke(); P.zeig(491, my + 6 * Math.sin(t * 2.4), pb * k * p);
      schild(56, oben, 850, 1532 - oben); F.tafel(t, { ab: z.ende + .25, an: 'm', x: 481, y: 1146, u: 1496, b: 740, name: { ...KL, px: 54, f: TINTE }, preis: { ...SW, px: 156, f: ROT }, knopf: { ...SW, px: 50, bg: PETROL, f: CREME, rand: TINTE, linie: 8, r: 50, h: 98 }, versand: { ...KL, px: 38, f: TINTE } });
    }
    if (zu > 0 && zu < 1) { g.fillStyle = TINTE; g.beginPath(); g.rect(0, 0, W, H); g.arc(491, 900, 1250 * (1 - E.ein(zu)), 0, TAU, true); g.fill(); } // Kreisblende
    const ruck = Math.floor(t * 12); g.save(); g.translate(0, ruck % 9 === 0 ? 3 : 0); g.drawImage(film, 0, 0); g.restore();
    F.kennung({ ...KL, px: 29, hoch: .29, r: 29, voll: [TINTE, CREME], leer: [CREME, TINTE, TINTE] });
  };
}
