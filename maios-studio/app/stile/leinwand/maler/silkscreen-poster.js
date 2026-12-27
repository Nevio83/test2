// Reiseplakate im Siebdruck: vier Orte, vier Helfer fürs Auto. Jede Farbe wird einzeln mit dem Rakel über das Blatt gezogen.

import { W, H, E, seg, clamp, lerp, TAU, gemalt, wuerfel } from '../film.js';
import { papier } from '../bild.js';
import { produkt } from '../produkt.js';

const INK = '#1B2440', CREME = '#F8EBCB';

/** Orte: Farben der Reihe nach, jede eine eigene Lage. (0, 0) links oben, Straße ab y 1240. */
const ORTE = {
  stadt: { name: 'STADT', himmel: '#F2B84B', vorn: '#2F8F8A', wagen: '#D9412F', lagen: (r) => [
    ['#F7D98C', (q) => { q.arc(720, 560, 210, 0, TAU); q.fill(); }],
    ['#2F8F8A', (q) => { for (let i = 0; i < 9; i++) { const b = r.von(90, 170), h = r.von(330, 640); q.fillRect(i * 124 - 40, 1240 - h, b, h); } q.beginPath(); q.moveTo(470, 640); q.lineTo(500, 380); q.lineTo(530, 640); q.fill(); q.fillRect(440, 640, 120, 600); }],
    ['#D9412F', (q) => { for (let i = 0; i < 7; i++) { const b = r.von(110, 180), h = r.von(170, 360); q.fillRect(i * 165 - 60, 1240 - h, b, h); q.beginPath(); q.moveTo(i * 165 - 72, 1240 - h); q.lineTo(i * 165 - 60 + b / 2, 1240 - h - 64); q.lineTo(i * 165 - 48 + b, 1240 - h); q.fill(); } }],
    [CREME, (q) => { const f = wuerfel(6); for (let j = 0; j < 17; j++) for (let i = 0; i < 24; i++) if (f() < .36) q.fillRect(i * 46 + 10, 680 + j * 34, 17, 20); }]] },
  berge: { name: 'BERGE', himmel: '#7EC4D0', vorn: '#2E6B4F', wagen: '#E0522D', lagen: () => [
    [CREME, (q) => { q.arc(260, 560, 120, 0, TAU); q.fill(); for (let i = 0; i < 5; i++) q.fillRect(560 + (i % 2) * 90, 470 + i * 30, 330 - i * 26, 13); }],
    ['#3F6FA8', (q) => { q.moveTo(-40, 1240); q.lineTo(250, 700); q.lineTo(410, 930); q.lineTo(690, 520); q.lineTo(1130, 1240); q.fill(); }],
    [CREME, (q) => { for (const l of [[[690, 520], [610, 637], [660, 690], [694, 640], [736, 720], [782, 670]], [[250, 700], [196, 800], [236, 850], [262, 800], [312, 850], [330, 815]]]) { q.moveTo(...l[0]); l.slice(1).forEach((p) => q.lineTo(...p)); q.closePath(); } q.fill(); }],
    ['#2E6B4F', (q) => { q.moveTo(-40, 1240); q.lineTo(-40, 1070); q.quadraticCurveTo(260, 960, 560, 1080); q.quadraticCurveTo(820, 1180, 1120, 1040); q.lineTo(1120, 1240); q.fill(); for (let i = 0; i < 15; i++) { const x = i * 78 - 20, y = 1100 + 40 * Math.sin(i * 1.7), h = 130 + 44 * Math.sin(i * 2.9); q.beginPath(); for (let k = 0; k < 3; k++) { q.moveTo(x - 44 + k * 9, y - k * h * .27); q.lineTo(x, y - h * .5 - k * h * .27); q.lineTo(x + 44 - k * 9, y - k * h * .27); } q.fill(); } }]] },
  winter: { name: 'WINTER', himmel: '#2C4A7C', vorn: '#F4F1E4', wagen: '#E9A23B', dunkel: true, lagen: (r) => [
    [CREME, (q) => { q.arc(850, 450, 92, 0, TAU); q.fill(); }],
    ['#5F8BC0', (q) => { q.moveTo(-40, 1240); q.lineTo(-40, 940); q.quadraticCurveTo(240, 760, 520, 930); q.quadraticCurveTo(800, 1060, 1120, 850); q.lineTo(1120, 1240); q.fill(); }],
    ['#F4F1E4', (q) => { q.moveTo(-40, 1240); q.lineTo(-40, 1080); q.quadraticCurveTo(330, 940, 640, 1090); q.quadraticCurveTo(860, 1180, 1120, 1070); q.lineTo(1120, 1240); q.fill(); for (let i = 0; i < 90; i++) { q.beginPath(); q.arc(r() * W, r() * 1150, r.von(4, 11), 0, TAU); q.fill(); } }],
    ['#1E3A34', (q) => { for (const [x, y, s] of [[150, 1130, 1.5], [310, 1100, 1], [860, 1130, 1.3], [985, 1100, .9]]) { q.beginPath(); for (let k = 0; k < 3; k++) { q.moveTo(x - (70 - k * 16) * s, y - k * 58 * s); q.lineTo(x, y - (110 + k * 58) * s); q.lineTo(x + (70 - k * 16) * s, y - k * 58 * s); } q.fill(); q.fillRect(x - 8 * s, y, 16 * s, 40 * s); } }]] },
  kueste: { name: 'KÜSTE', himmel: '#F6D58B', vorn: '#E3A75E', wagen: '#1F7A8C', lagen: () => [
    ['#EE7B4C', (q) => { q.arc(300, 860, 230, Math.PI, TAU); q.fill(); for (let i = 0; i < 4; i++) q.fillRect(-20, 470 + i * 62, 1120, 16 - i * 3); }],
    ['#1F7A8C', (q) => { q.fillRect(-40, 860, 1160, 390); }],
    [CREME, (q) => { for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) { const x = i * 210 + (j % 2) * 100 - 60, y = 920 + j * 42; q.moveTo(x, y); q.quadraticCurveTo(x + 40, y - 22, x + 80, y); q.quadraticCurveTo(x + 40, y - 10, x, y); } q.fill(); q.beginPath(); q.moveTo(700, 1130); q.lineTo(728, 560); q.lineTo(832, 560); q.lineTo(860, 1130); q.fill(); q.fillRect(712, 500, 136, 24); }],
    ['#C7382E', (q) => { for (const [y, h] of [[620, 90], [800, 96], [990, 100]]) { const a = (v) => (v - 560) / 570 * 28; q.beginPath(); q.moveTo(728 - a(y), y); q.lineTo(832 + a(y), y); q.lineTo(832 + a(y + h), y + h); q.lineTo(728 - a(y + h), y + h); q.fill(); } q.fillRect(742, 440, 76, 62); q.beginPath(); q.moveTo(726, 442); q.lineTo(780, 392); q.lineTo(834, 442); q.fill(); q.beginPath(); q.moveTo(560, 1250); q.quadraticCurveTo(760, 1090, 1120, 1130); q.lineTo(1120, 1250); q.fill(); }]] },
  see: { name: 'AM SEE', himmel: '#F0A58F', vorn: '#6C5B9C', wagen: '#F4C542', dunkel: true, lagen: () => [
    ['#F7D9A0', (q) => { q.arc(520, 900, 250, Math.PI, TAU); q.fill(); }],
    ['#6C5B9C', (q) => { q.moveTo(-40, 910); q.lineTo(180, 690); q.lineTo(330, 800); q.lineTo(560, 640); q.lineTo(800, 830); q.lineTo(960, 720); q.lineTo(1120, 860); q.lineTo(1120, 910); q.fill(); }],
    ['#2C6E91', (q) => { q.fillRect(-40, 905, 1160, 345); }],
    [CREME, (q) => { for (let i = 0; i < 9; i++) q.fillRect(520 - (150 - i * 13) + (i % 2 ? 26 : -20), 940 + i * 30, 300 - i * 26, 10); q.beginPath(); q.moveTo(196, 1010); q.lineTo(196, 760); q.lineTo(330, 1010); q.fill(); q.beginPath(); q.moveTo(180, 1010); q.lineTo(180, 800); q.lineTo(100, 1010); q.fill(); }]] },
  nacht: { name: 'BEI NACHT', himmel: '#1E2A52', vorn: '#3E4E8C', wagen: '#D9412F', lagen: (r) => [
    ['#F6D98A', (q) => { q.arc(730, 560, 130, 0, TAU); q.fill(); for (let i = 0; i < 60; i++) { q.beginPath(); q.arc(r() * W, r() * 900, r.von(2.5, 6), 0, TAU); q.fill(); } }],
    ['#3E4E8C', (q) => { q.moveTo(-40, 1240); q.lineTo(-40, 1000); q.lineTo(200, 800); q.lineTo(420, 980); q.lineTo(640, 760); q.lineTo(900, 1000); q.lineTo(1120, 860); q.lineTo(1120, 1240); q.fill(); }],
    ['#0E1734', (q) => { for (let i = 0; i < 13; i++) { const x = i * 92 - 20, h = 210 + 70 * Math.sin(i * 2.3); q.beginPath(); for (let k = 0; k < 4; k++) { q.moveTo(x - 60 + k * 11, 1240 - k * h * .24); q.lineTo(x, 1240 - h * .46 - k * h * .24); q.lineTo(x + 60 - k * 11, 1240 - k * h * .24); } q.fill(); } }],
    ['#EE8A3C', (q) => { q.moveTo(120, 1240); q.lineTo(260, 1040); q.lineTo(400, 1240); q.fill(); }], ['#F6D98A', (q) => { q.moveTo(222, 1240); q.lineTo(260, 1090); q.lineTo(298, 1240); q.fill(); }]] }
};

export async function baue(F) {
  await F.schriften({ Plakat: 'anton-400', Text: ['oswald-600', '600'] });
  const { cfg, g, z } = F, B = F.schlag, bogen = papier('#F3E8CF', { staerke: .3 }), PL = { s: 'Plakat', g: 400 }, TX = { s: 'Text', g: 600 };
  const Ps = await Promise.all(cfg.halte.map((h) => produkt(F, h.foto))), rauh = gemalt(540, 960, (q) => { const d = q.createImageData(540, 960), w = wuerfel(8); for (let i = 3; i < d.data.length; i += 4) d.data[i] = w() < .035 ? 150 : 0; q.putImageData(d, 0, 0); });
  // Jede Lage als eigenes Bild mit rauem Druck
  const blaetter = cfg.halte.map((h, n) => { const o = ORTE[h.ort], lage = (f, tu) => gemalt(W, H, (q) => { q.fillStyle = f; q.beginPath(); tu(q); q.globalCompositeOperation = 'destination-out'; q.imageSmoothingEnabled = false; q.drawImage(rauh, 0, 0, W, H); }); return { ...h, o, ab: z[`halt${n}`], bis: z[`halt${n + 1}`] ?? z.ende, lagen: [lage(o.himmel, (q) => q.fillRect(0, 0, W, H)), ...o.lagen(wuerfel(n + 11)).map(([f, tu]) => lage(f, tu)), lage(INK, (q) => { q.fillRect(0, 1238, W, 150); q.fillStyle = o.vorn; q.fillRect(0, 1388, W, H); })] }; });
  const auto = (x, y, s, farbe, dreh, ladung) => { // Kombi von der Seite, drei Farben
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = 'rgba(10,14,30,.35)'; g.beginPath(); g.ellipse(0, 4, 250, 16, 0, 0, TAU); g.fill();
    g.fillStyle = farbe; g.fill(new Path2D('M-236 -44C-244 -92 -232 -120 -198 -126L-150 -132C-122 -190 -92 -206 -30 -208H56C96 -206 124 -178 150 -132C206 -126 238 -112 242 -70L240 -40Q238 -30 224 -30H-222Q-234 -30 -236 -44Z'));
    g.fillStyle = CREME; g.fill(new Path2D('M-122 -134C-104 -174 -84 -188 -42 -189V-134ZM-24 -189H50C80 -188 98 -168 116 -134H-24Z')); g.fillRect(-236, -84, 476, 7); g.fillStyle = '#F6D98A'; g.beginPath(); g.ellipse(226, -92, 12, 16, 0, 0, TAU); g.fill(); g.fillStyle = '#C7382E'; g.fillRect(-240, -106, 12, 26);
    if (ladung) { g.fillStyle = INK; g.fillRect(-96, -218, 146, 8); g.fillStyle = '#8A5A33'; g.fillRect(-80, -262, 74, 44); g.fillStyle = '#2F8F8A'; g.fillRect(-2, -248, 46, 30); g.strokeStyle = CREME; g.lineWidth = 4; g.strokeRect(-80, -262, 74, 44); }
    for (const q of [-142, 146]) { g.fillStyle = INK; g.beginPath(); g.arc(q, -34, 44, 0, TAU); g.fill(); g.fillStyle = CREME; g.beginPath(); g.arc(q, -34, 21, 0, TAU); g.fill(); g.save(); g.translate(q, -34); g.rotate(dreh); g.fillStyle = INK; for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.fillRect(-3, -21, 6, 14); } g.restore(); }
    g.restore();
  };
  F.klang(0, 'stempel', .5); blaetter.forEach((b) => { F.klang(b.ab - .12, 'papier', .6); for (let i = 0; i < 4; i++) F.klang(b.ab + .06 + i * B / 2, 'wisch', .45); F.klang(b.ab + 2 * B, 'stempel', .8); }); F.klang(z.ende - .1, 'papier', .6); F.klang(z.ende + .5, 'plopp', .6);

  const blatt = (b, t) => { // Ein Plakat; t in Sekunden seit seinem Auftritt
    g.drawImage(bogen, 0, 0, W, H);
    b.lagen.forEach((l, i) => { const p = E.beide(clamp((t + .1 - i * B * .42) / .34)); if (p <= 0) return; const dx = [0, 4, -3, 3, -4, 2][i] || 0; g.save(); g.beginPath(); g.rect(0, 0, W, H * p); g.clip(); g.drawImage(l, dx, dx * .6); if (p < 1) { g.fillStyle = b.o.himmel; g.fillRect(0, H * p - 16, W, 16); g.fillStyle = '#3A2B20'; g.fillRect(0, H * p - 6, W, 26); } g.restore(); });
    const da = E.wucht(clamp((t - 1.5 * B) / .6)); g.fillStyle = CREME; for (let i = 0; i < 8; i++) g.fillRect(((i * 170 - t * 420) % 1360 + 1360) % 1360 - 150, 1314, 92, 9);
    auto(lerp(-320, 330, da) + t * 14, 1300 + 2 * Math.sin(t * 22), .98, b.o.wagen, t * 9, true);
  };
  return (t) => {
    const nr = blaetter.findIndex((b, i) => t >= b.ab - .25 && t < (blaetter[i + 1]?.ab ?? 1e9) - .25);
    if (nr < 0) { // Stapel mit dem Haken
      blatt(blaetter[0], 3 + t);
      const zl = F.zeilen(cfg.hook, 190, 860, PL), px = F.passend(zl, 190, 860, PL); zl.forEach((s, i) => F.text(s, 56, 470 + i * px * 1.13, px, { ...PL, f: INK, sch: [7, 7, CREME] }));
    } else {
      const b = blaetter[nr], u = t - b.ab, rein = E.wucht(clamp((u + .25) / .4));
      if (rein < 1) { if (nr) blatt(blaetter[nr - 1], b.ab - blaetter[nr - 1].ab); else blatt(blaetter[0], 3 + t); }
      g.save(); g.translate(0, (1 - rein) * H); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = rein < 1 ? 50 : 0; g.fillStyle = '#F3E8CF'; g.fillRect(0, 0, W, H); g.shadowBlur = 0;
      blatt(b, u);
      // Ortsname gedruckt, Produkt als aufgeklebtes Foto
      const px = F.passend(b.o.name, 226, 860, PL), p = E.beide(seg(u, .5 * B, .5 * B + .3)); if (p > 0) { g.save(); g.beginPath(); g.rect(0, 262, W * p, 290); g.clip(); F.text(b.o.name, 56, 520, px, { ...PL, f: nr % 2 || b.ort === 'nacht' || b.ort === 'winter' ? CREME : INK, a: raus(t) }); g.restore(); }
      const S = Ps[nr], bb = S.passt(470, 430), k = E.feder(seg(u, 2 * B, 2 * B + .55)) * raus(t);
      if (k > .02) { const x = 610, y = 850, r0 = 292; g.save(); g.translate(x, y); g.rotate(.05 * Math.sin(u * 1.7) - .05); g.scale(k, k); g.fillStyle = INK; g.beginPath(); g.arc(9, 11, r0, 0, TAU); g.fill(); g.fillStyle = CREME; g.beginPath(); g.arc(0, 0, r0, 0, TAU); g.fill(); g.strokeStyle = b.o.wagen; g.lineWidth = 13; g.beginPath(); g.arc(0, 0, r0 - 20, 0, TAU); g.stroke(); S.zeig(0, 0, bb); g.restore(); }
      const w = E.wucht(seg(u, 2.5 * B, 2.5 * B + .4)); if (w > 0 && raus(t) > 0) { const zeile = b.wort, q = F.passend(zeile, 74, 560, TX), bw = F.breite(zeile, q, TX) + 56, bp = F.breite(b.preis, 74, PL) + 56; g.save(); g.globalAlpha = raus(t); g.translate((1 - w) * -900, 0); g.fillStyle = INK; g.fillRect(56, 1404, bw, 104); g.fillStyle = b.o.wagen; g.fillRect(56 + bw, 1404, bp, 104); F.text(zeile, 84, 1456 + q * .36, q, { ...TX, f: CREME }); F.text(b.preis, 84 + bw, 1484, 74, { ...PL, f: b.o.dunkel ? INK : '#FFFDF4' }); g.restore(); }
      g.restore();
    }
    const s = E.wucht(seg(t, z.ende - .15, z.ende + .4));
    if (s > 0) { // Letztes Blatt: alle vier
      g.save(); g.translate(0, (1 - s) * H); g.drawImage(bogen, 0, 0, W, H); g.fillStyle = '#D9412F'; g.fillRect(0, 0, W, 1040); g.fillStyle = '#F2B84B'; g.beginPath(); g.arc(491, 1040, 470, Math.PI, TAU); g.fill(); g.fillStyle = 'rgba(248,235,203,.5)'; for (let i = 0; i < 15; i++) { const w = Math.PI + (i + .5) / 15 * Math.PI; g.beginPath(); g.moveTo(491 + Math.cos(w - .03) * 490, 1040 + Math.sin(w - .03) * 490); g.lineTo(491 + Math.cos(w) * 1500, 1040 + Math.sin(w) * 1500); g.lineTo(491 + Math.cos(w + .03) * 490, 1040 + Math.sin(w + .03) * 490); g.fill(); } g.fillStyle = INK; g.fillRect(0, 1034, W, 12);
      Ps.forEach((S, i) => { const x = [270, 712, 270, 712][i], y = [476, 476, 826, 826][i], q = E.feder(seg(t, z.ende + .1 + i * .1, z.ende + .6 + i * .1)); if (q <= 0) return; g.save(); g.translate(x, y); g.scale(q, q); g.fillStyle = CREME; g.beginPath(); g.arc(0, 0, 164, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); S.zeig(0, 0, S.passt(250, 236)); g.restore(); });
      g.restore(); F.tafel(t, { ab: z.ende + .3, x: 56, y: 1170, b: 850, name: { ...PL, px: 118, f: INK, zeile: 1.12 }, knopf: { ...PL, px: 60, bg: '#D9412F', f: CREME, r: 0, h: 112 }, knopfAb: 36, versand: { ...TX, px: 42, f: INK } });
    }
    F.kennung({ ...TX, px: 30, r: 0, voll: [INK, CREME], leer: [CREME, INK, INK] });
  };
  function raus(t) { return 1 - seg(t, z.ende - .1, z.ende); }
}
