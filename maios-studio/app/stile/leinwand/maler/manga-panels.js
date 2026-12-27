// Manga: Bildfelder in Schwarz-Weiß knallen im Takt auf die Seite, Tempolinien, Geräuschwörter. Der Gegner ist der Dreck, Farbe hat nur das Produkt.

import { W, H, E, seg, clamp, lerp, TAU, gemalt, wuerfel } from '../film.js';
import { produkt } from '../produkt.js';

const INK = '#141213', PAPIER = '#FBFAF4', ROT = '#E5252A';

export async function baue(F) {
  await F.schriften({ Knall: 'luckiest-guy-400', Hand: 'patrick-hand-400' });
  const { cfg, g, z } = F, P = await produkt(F), KN = { s: 'Knall', g: 400 }, HD = { s: 'Hand', g: 400 };
  const punkte = (r, a = 18) => g.createPattern(gemalt(a, a, (q) => { q.fillStyle = INK; for (const [x, y] of [[0, 0], [a, 0], [0, a], [a, a], [a / 2, a / 2]]) { q.beginPath(); q.arc(x, y, r, 0, TAU); q.fill(); } }), 'repeat'), folie = [punkte(2.4), punkte(4), punkte(5.6)];
  const pb = P.passt(700, 760), ph = pb * P.v;
  const druck = gemalt(pb + 40, ph + 40, (q) => { q.translate(20, 20); const f = P.umrissPfad(pb); q.lineJoin = 'round'; q.strokeStyle = PAPIER; q.lineWidth = 34; q.stroke(f); q.drawImage(P.stufen(pb, [INK, ROT, '#fff'], { grenzen: [.36, .68], weich: 1.6, ton: { ausgleich: .7, relief: .25 } }), 0, 0, pb, ph); q.save(); q.clip(f, 'evenodd'); q.drawImage(P.raster(pb, { zelle: 11, winkel: .78, farbe: INK, voll: .6, von: .3, bis: .8, ton: { ausgleich: .7 } }), 0, 0, pb, ph); q.restore(); q.drawImage(P.tusche(pb, { farbe: INK, sigma: 1.2 }), 0, 0, pb, ph); q.strokeStyle = INK; q.lineWidth = 9; q.stroke(f); });

  const feld = (p, tu, grund = '#fff') => { g.save(); g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); const q = new Path2D(); p.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.closePath(); g.save(); g.clip(q); g.fillStyle = grund; g.fillRect(0, 0, W, H); tu(); g.restore(); g.strokeStyle = INK; g.lineWidth = 11; g.lineJoin = 'miter'; g.stroke(q); g.restore(); };
  /** Tempolinien auf einen Punkt zu. */
  const zug = (x, y, innen, n, saat, farbe = INK, flach = 1) => { const w = wuerfel(saat); g.fillStyle = farbe; g.beginPath(); for (let i = 0; i < n; i++) { const a = (i + w.von(-.4, .4)) / n * TAU, d = w.von(.004, .016), r0 = innen * w.von(.85, 1.6), R = 1900; g.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0 * flach); g.lineTo(x + Math.cos(a - d) * R, y + Math.sin(a - d) * R); g.lineTo(x + Math.cos(a + d) * R, y + Math.sin(a + d) * R); } g.fill(); };
  const strich = (y0, y1, saat, n = 60) => { const w = wuerfel(saat); g.fillStyle = INK; for (let i = 0; i < n; i++) { const y = lerp(y0, y1, w()), h = w.von(1.5, 7), x = w() < .5 ? -10 : w.von(300, 900); g.beginPath(); g.moveTo(x, y); g.lineTo(x + w.von(300, 900), y + h / 2); g.lineTo(x, y + h); g.fill(); } };
  /** Gegner: Fleck, tropfender Belag oder Karton, mit bösem Gesicht. */
  const gegner = (x, y, s, t, laune = 1) => {
    g.save(); g.translate(x, y); g.scale(s, s); const w = wuerfel(5), wab = (i) => 1 + .035 * Math.sin(t * 9 + i * 1.9); g.fillStyle = INK; g.strokeStyle = PAPIER; g.lineJoin = 'round';
    if (cfg.gegner === 'karton') { g.lineWidth = 10; g.strokeStyle = INK; g.fillStyle = '#fff'; for (const p of ['M-250 -150L250 -190V200L-250 230Z', 'M-250 -150L-330 -250L170 -290L250 -190Z']) { g.fill(new Path2D(p)); g.stroke(new Path2D(p)); } g.fillStyle = folie[1]; g.fill(new Path2D('M-250 -150L-330 -250L170 -290L250 -190Z')); g.fillStyle = folie[0]; g.fill(new Path2D('M-250 90L250 60V200L-250 230Z')); g.fillStyle = INK; g.fill(new Path2D('M-40 -167L30 -173V-96L-40 -90Z')); }
    else { g.beginPath(); const n = 22; for (let i = 0; i <= n; i++) { const a = i / n * TAU, r = (i % 2 ? 205 : 285) * wab(i % n) * (1 + .16 * wuerfel((i % n) + 3)()), k = cfg.gegner === 'tropf' && Math.sin(a) > .3 && i % 2 === 0 ? 1.35 : 1, px = Math.cos(a) * r * 1.08, py = Math.sin(a) * r * .86 * k; if (i) { const b = (i - .5) / n * TAU; g.quadraticCurveTo(Math.cos(b) * 215, Math.sin(b) * 178, px, py); } else g.moveTo(px, py); } g.fill(); g.fillStyle = PAPIER; for (const [a, b, c] of [[-150, -130, 26], [-96, -168, 14], [168, -96, 12]]) { g.beginPath(); g.ellipse(a, b, c * 1.5, c, -.5, 0, TAU); g.fill(); } for (let i = 0; i < 9; i++) { g.fillStyle = INK; g.beginPath(); const a = w() * TAU, r = w.von(300, 400); g.arc(Math.cos(a) * r, Math.sin(a) * r * .8, w.von(8, 26), 0, TAU); g.fill(); } }
    // Gesicht
    const kasten = cfg.gegner === 'karton', auge = kasten ? INK : '#fff', pupille = kasten ? '#fff' : ROT; g.translate(0, kasten ? 10 : -20);
    for (const q of [-1, 1]) { g.save(); g.scale(q, 1); g.fillStyle = auge; g.beginPath(); if (laune > 0) { g.moveTo(26, -8); g.quadraticCurveTo(60, 42, 128, 18); g.lineTo(148, -58); g.closePath(); } else g.ellipse(82, -8, 46, 54, 0, 0, TAU); g.fill(); g.fillStyle = pupille; g.beginPath(); g.arc(laune > 0 ? 88 : 80, laune > 0 ? 0 : 14, laune > 0 ? 13 : 16, 0, TAU); g.fill(); if (laune <= 0) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(126, 34); g.quadraticCurveTo(160, 92, 126, 104); g.quadraticCurveTo(96, 92, 126, 34); g.fill(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); } g.restore(); }
    g.fillStyle = auge; g.beginPath(); if (laune > 0) { const m = 26 + 16 * Math.abs(Math.sin(t * 11)); g.moveTo(-128, 66); for (let i = 0; i <= 10; i++) g.lineTo(-128 + i * 25.6, 66 + (i % 2 ? 26 : 0)); for (let i = 10; i >= 0; i--) g.lineTo(-108 + i * 21.6, 84 + m + 26 * Math.sin(i / 10 * Math.PI) - (i % 2 ? 24 : 0)); } else { g.moveTo(-54, 108); g.quadraticCurveTo(0, 62, 54, 108); g.quadraticCurveTo(0, 84, -54, 108); } g.closePath(); g.fill(); g.restore();
  };
  /** Entschlossener Blick, sehr nah. */
  const augen = (x, y, s, t) => {
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = INK; for (const p of ['M-620 -190L-420 -60L-380 -170L-250 -40L-190 -150L-40 -10L40 -160L170 -44L250 -170L390 -52L430 -170L620 -40V-400H-620Z']) g.fill(new Path2D(p));
    const zu = (t % 2.7) > 2.55 ? .1 : 1;
    for (const q of [-1, 1]) { g.save(); g.scale(q, 1); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(84, 60); g.quadraticCurveTo(210, 60 - 104 * zu, 380, 20); g.quadraticCurveTo(330, 60 + 84 * zu, 200, 60 + 92 * zu); g.quadraticCurveTo(120, 60 + 80 * zu, 84, 60); g.fill(); g.save(); g.clip(); g.fillStyle = INK; g.beginPath(); g.ellipse(226, 66, 62, 82, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(226 + q * -22, 38, 19, 25, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(226 + q * 24, 100, 9, 11, 0, 0, TAU); g.fill(); g.restore(); g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = 22; g.beginPath(); g.moveTo(72, 62); g.quadraticCurveTo(210, 52 - 104 * zu, 402, 8); g.stroke(); g.lineWidth = 8; g.beginPath(); g.moveTo(140, 146); g.quadraticCurveTo(220, 168, 318, 128); g.stroke(); g.lineWidth = 34; g.beginPath(); g.moveTo(58, 2); g.lineTo(408, -96); g.stroke(); g.restore(); }
    g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(-6, 170); g.lineTo(-26, 226); g.lineTo(12, 236); g.stroke(); g.lineWidth = 5; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(420 + i * 24, 120); g.lineTo(396 + i * 24, 200); g.stroke(); }
    g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 7; const tr = (t * 50) % 90; g.beginPath(); g.moveTo(-470, 60 + tr); g.quadraticCurveTo(-440, 116 + tr, -470, 128 + tr); g.quadraticCurveTo(-500, 116 + tr, -470, 60 + tr); g.fill(); g.stroke(); g.restore();
  };
  /** Kasten mit Handschrift. */
  const kasten = (s, x, y, px, breit, p = 1, o = {}) => { if (p <= 0) return; const zl = F.zeilen(s, px, breit, HD), q = F.passend(zl, px, breit, HD), b = Math.max(...zl.map((k) => F.breite(k, q, HD))) + 52, h = zl.length * q * 1.02 + 34; g.save(); g.globalAlpha *= Math.min(1, p * 2); g.translate(o.rechts ? x - b : x, y + (1 - p) * 26); g.fillStyle = INK; g.fillRect(8, 9, b, h); g.fillStyle = o.f || '#fff'; g.fillRect(0, 0, b, h); g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(0, 0, b, h); zl.forEach((k, i) => F.text(k, 26, 18 + q * .8 + i * q * 1.02, q, { ...HD, f: o.t || INK })); g.restore(); };
  /** Geräuschwort, Buchstaben werden größer und tanzen. */
  const laut = (s, x, y, px, dreh, p, f = INK, breit = 860) => {
    if (p <= 0) return; const n = s.length, gr = (i) => px * (.72 + .5 * i / n); let ges = 0; for (let i = 0; i < n; i++) ges += F.breite(s[i], gr(i), KN) * .96; const k = Math.min(1, breit / ges) * lerp(1.7, 1, E.aus(clamp(p * 1.4))); g.save(); g.translate(x, y); g.rotate(dreh); g.scale(k, k); let q = -ges / 2;
    for (const lage of [0, 1]) { q = -ges / 2; for (let i = 0; i < n; i++) { const m = gr(i), b = F.breite(s[i], m, KN); g.save(); g.translate(q + b / 2, (i % 2 ? -.07 : .05) * px); g.rotate((i % 2 ? 1 : -1) * .06); F.text(s[i], 0, m * .36, m, { ...KN, an: 'm', f: lage ? f : PAPIER, k: lage ? null : [PAPIER, m * .26], deko: true }); if (!lage) F.text(s[i], 7, m * .36 + 8, m, { ...KN, an: 'm', f: INK, k: [INK, m * .1], deko: true }); g.restore(); q += b * .96; } } g.restore();
  };
  F.klang(.0, 'stempel', .8); F.klang(F.schlag, 'stempel', .8); F.klang(F.schlag * 2, 'stempel', .9); F.klang(z.lage, 'aufprall', .7); F.klang(z.lage + .5, 'tief', .5); F.klang(z.eins - .3, 'steigt', .5); F.klang(z.eins, 'knall', 1); F.klang(z.eins + .1, cfg.geraeusch[1], .8); const je = (z.ende - z.zwei) / 3; for (let i = 0; i < 3; i++) F.klang(z.zwei + i * je, 'stempel', .8); F.klang(z.ende, 'whoosh', .6); F.klang(z.ende + .4, 'stempel', .6);
  const B = F.schlag, L = 40, R = 912; // Seitenränder

  return (t) => {
    const n12 = Math.floor(t * 12), stoss = (ab, w = 16) => { const p = 1 - seg(t, ab, ab + .3); return t >= ab && p > 0 ? p * w * (n12 % 2 ? 1 : -1) : 0; };
    g.fillStyle = PAPIER; g.fillRect(0, 0, W, H); g.save(); g.translate(stoss(z.eins, 26) + stoss(z.lage) + stoss(B, 10) + stoss(B * 2, 14), stoss(z.eins, -18));
    if (t < z.lage) {
      // Seite 1: Haken, Blick, Gegner
      feld([[L, 280], [R, 280], [R, 700], [L, 780]], () => { zug(476, 520, 420, 90, n12 % 3 + 3, INK, .62); });
      const { zl, px } = F.satz(cfg.hook, 150, 770, 370, KN); g.save(); g.translate(476, 512); g.rotate(-.035); zl.forEach((s, i) => { const y = (i - (zl.length - 1) / 2) * px * 1.02 + px * .34; F.text(s, 6, y + 8, px, { ...KN, an: 'm', f: INK, k: [INK, 34], deko: true }); F.text(s, 0, y, px, { ...KN, an: 'm', f: INK, k: [PAPIER, 30] }); }); g.restore();
      const a = E.wucht(seg(t, B - .1, B + .14)); if (a > 0) { g.save(); g.translate((1 - a) * -1000, 0); feld([[L, 806], [R, 726], [R, 1070], [L, 1130]], () => { strich(730, 1130, n12 % 3, 40); g.fillStyle = '#fff'; g.fillRect(150, 900, 650, 300); augen(476, 910, .82 + t * .02, t); }); g.restore(); }
      const b = E.wucht(seg(t, B * 2 - .1, B * 2 + .14)); if (b > 0) { g.save(); g.translate(0, (1 - b) * 900); feld([[L, 1156], [R, 1096], [R, 1700], [L, 1700]], () => { g.fillStyle = folie[2]; g.fillRect(0, 1090, W, 700); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(476, 1420, 420, 300, 0, 0, TAU); g.fill(); gegner(476, 1418, .8, t); }); g.restore(); kasten(cfg.akte[0], L + 24, 1172, 50, 560, seg(t, B * 2 + .1, B * 2 + .4)); }
    } else if (t < z.eins) {
      // Seite 2: Der Gegner lacht
      feld([[L, 280], [R, 280], [R, 1700], [L, 1700]], () => { g.fillStyle = INK; g.fillRect(0, 0, W, H); zug(476, 980, 460, 110, n12 % 3 + 11, '#fff', .9); g.beginPath(); g.ellipse(476, 990, 400, 370, 0, 0, TAU); g.fillStyle = '#fff'; g.fill(); g.fillStyle = folie[0]; g.fill(); gegner(476, 1000 + 8 * Math.sin(t * 22), lerp(.9, 1.22, seg(t, z.lage, z.eins)), t); });
      laut('HAHAHA', 476, 620, 190, -.1, seg(t, z.lage + .15, z.lage + .5), '#fff', 800); kasten(cfg.akte[1], L + 26, 1390, 74, 760, seg(t, z.lage + .1, z.lage + .35));
    } else if (t < z.zwei) {
      // Seite 3: Das Produkt schlägt ein
      const u = t - z.eins, k = lerp(2.6, 1, E.wucht(clamp(u / .28))) * (1 + u * .02); g.fillStyle = '#fff'; g.fillRect(-60, -60, W + 120, H + 120); zug(476, 930, 430, 130, n12 % 3 + 21, INK, 1.05);
      g.save(); g.translate(476, 930); g.rotate(-.04); g.scale(k, k); g.drawImage(druck, -pb / 2 - 20, -ph / 2 - 20); g.restore();
      laut(cfg.geraeusch[0], 476, 470, 230, -.12, seg(t, z.eins + .12, z.eins + .5), ROT); kasten(`${cfg.der} ${cfg.wort}!`, R - 10, 1390, 82, 780, seg(t, z.eins + .35, z.eins + .6), { rechts: true, f: INK, t: '#fff' });
      if (u < .14) { g.fillStyle = '#fff'; g.globalAlpha = 1 - u / .14; g.fillRect(-60, -60, W + 120, H + 120); g.globalAlpha = 1; }
    } else if (t < z.ende) {
      // Seite 4: drei schräge Felder, jedes mit einem Fakt und einem Ausschnitt
      const stelle = cfg.teile.length > 1 ? [cfg.teile[0], [50, 50], cfg.teile[1]] : [[30, 30], [50, 50], [70, 70]];
      for (let i = 0; i < 3; i++) { const ab = z.zwei + i * je, p = E.wucht(seg(t, ab - .05, ab + .2)); if (p <= 0) continue; const o = [[280, 280], [746, 666], [1036, 1116]][i], u = [[720, 640], [1010, 1090], [1700, 1700]][i], s = i % 2 ? 1 : -1; g.save(); g.translate((1 - p) * s * 1000, 0); feld([[L, o[0]], [R, o[1]], [R, u[1]], [L, u[0]]], () => { const my = (Math.min(...o) + Math.min(...u, 1520)) / 2; if (i === 1) { g.fillStyle = INK; g.fillRect(0, 0, W, H); zug(560, my, 240, 70, n12 % 3 + 2, '#fff', .6); } else { g.fillStyle = folie[i ? 1 : 0]; g.fillRect(0, 0, W, H); strich(o[0] - 60, u[0] + 60, n12 % 3 + i * 7, 26); } const m = [1.25, .56, 1.3][i] * (1 + (t - ab) * .03), [sx, sy] = stelle[i]; g.save(); g.translate(i === 1 ? 640 : 520, my); g.rotate([.05, -.09, .04][i]); g.scale(m, m); g.drawImage(druck, -pb * sx / 100 - 20, -ph * sy / 100 - 20); g.restore(); }); g.restore(); const zeile = cfg.fakten[i]; if (p >= 1) kasten(zeile, i === 1 ? L + 24 : i ? L + 24 : R - 14, [o[1] + 26, 1000 - 60, 1396][i] - (i === 1 ? 46 : 0), 60, 640, seg(t, ab + .15, ab + .35), { rechts: i === 0 }); }
    } else {
      // Schluss: Farbe
      const p = E.wucht(seg(t, z.ende, z.ende + .35)), hoch = (F.zeilen(cfg.ende.name, 66, 850, HD).length - 1) * 66, k = Math.min(1, (640 - hoch) / ph) * lerp(1.5, 1, p); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = ROT; g.beginPath(); g.arc(476, 660 - hoch * .6, (372 - hoch * .4) * p, 0, TAU); g.fill(); zug(476, 660 - hoch * .6, 430, 90, 4, INK, 1); g.fillStyle = PAPIER; g.fillRect(-20, 1048 - hoch, W + 40, H); g.fillStyle = INK; g.fillRect(-20, 1040 - hoch, W + 40, 11);
      g.save(); g.translate(476, 660); g.scale(k, k); g.strokeStyle = '#fff'; g.lineWidth = 26; g.lineJoin = 'round'; g.save(); g.translate(-pb / 2, -ph / 2); g.stroke(P.umrissPfad(pb)); g.restore(); P.zeig(0, 0, pb * (1 + .012 * Math.sin(t * 3))); g.restore();
      const q = seg(t, z.ende + .5, z.ende + .9); if (q > 0) gegner(806, 1432, .23 * E.feder(q), t, 0);
      F.tafel(t, { ab: z.ende + .2, x: 56, y: 1140, b: 850, u: 1510, name: { ...HD, px: 66, f: INK }, preis: { ...KN, px: 178, f: ROT, k: [INK, 14], sch: [8, 8, INK] }, knopf: { ...KN, px: 52, bg: INK, f: '#fff', r: 0, h: 100 }, versand: { ...HD, px: 48, f: INK } });
    }
    g.restore();
    F.kennung({ ...HD, px: 38, hoch: .3, r: 0, voll: [INK, '#fff'], leer: ['#fff', INK, INK], linie: 5 });
  };
}
