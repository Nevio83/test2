// Akte: Papier, dicke Umrisse und Rasterpunkte. Kommissar Katze sucht mit der Lupe, wer da auf dem Tisch steht, legt eine Akte an und löst den Fall.
// Beim Flugscheiben-Werfer ist die Katze selbst dran: Sie schubst die Tasse vom Tisch, das Urteil heißt mehr Spielzeit.

import { W, H, E, seg, clamp, lerp, TAU, gemalt, flaeche } from '../film.js';
import { papier } from '../bild.js';
import { produkt } from '../produkt.js';

const CREME = '#F4EAD3', TINTE = '#1D1B1A', ORANGE = '#F18A2B', DUNKEL = '#C9611A', BLAU = '#2C54BE', ROSA = '#F59AAE', ROT = '#D8342A', GELB = '#FFB627', WEISS = '#FFFDF6', LODEN = '#6F7F4A', LODENTIEF = '#4E5B32';

export async function baue(F) {
  await F.schriften({ Akte: ['special-elite-400', '400'], Laut: ['luckiest-guy-400', '400'] });
  const { cfg, g, z } = F, P = await produkt(F), kommissar = cfg.fall === 'kommissar', A = { s: 'Akte', g: 400 }, L = { s: 'Laut', g: 400 }, TISCH = 1300;
  const blatt = gemalt(W, H, (q) => { q.drawImage(papier(CREME, { saat: 8, staerke: .42, fasern: true }), 0, 0); q.fillStyle = 'rgba(90,60,20,.09)'; for (const x of [296, 772]) q.fillRect(x, 0, 3, H); });
  const raster = (farbe, s, r) => { const k = flaeche(s, s), q = k.getContext('2d'); q.fillStyle = farbe; for (const [x, y] of [[0, 0], [s, 0], [0, s], [s, s], [s / 2, s / 2]]) { q.beginPath(); q.arc(x, y, r, 0, TAU); q.fill(); } return g.createPattern(k, 'repeat'); };
  const punkte = raster(GELB, 26, 9.6), fein = raster('rgba(120,50,0,.26)', 14, 2.9), blaupunkt = raster('rgba(10,20,90,.4)', 16, 3.6);
  const linie = (d, lw = 9, f = TINTE) => { g.strokeStyle = f; g.lineWidth = lw; g.lineJoin = g.lineCap = 'round'; g.stroke(d instanceof Path2D ? d : new Path2D(d)); };
  const flaechig = (d, f, muster = fein, lw = 9) => { const p = d instanceof Path2D ? d : new Path2D(d); g.fillStyle = f; g.fill(p); if (muster) { g.fillStyle = muster; g.fill(p); } if (lw) linie(p, lw); };

  /** Katze: Kopfmitte bei (0, 0), Kopf 330 breit. arm = [x, y] in ihrem Feld, blick = Richtung der Augen, zu = Augen 0 offen … 1 zu */
  const katze = (x, y, s, { arm, blick = [0, 0], zu = 0, neig = 0, froh = 0, tief = 340, hut = kommissar } = {}) => {
    g.save(); g.translate(x, y); g.scale(s, s);
    flaechig(`M-120 90Q-176 250 -170 ${tief}H190Q196 230 122 84Z`, ORANGE); linie('M-150 250H-104M-160 310H-112M170 250H124M178 310H128', 13, DUNKEL);
    g.save(); g.rotate(neig); if (hut) { flaechig('M-112 -90Q-112 -262 0 -266Q112 -262 112 -90Z', LODEN); linie('M-44 -254Q-60 -180 -56 -120M44 -254Q60 -180 56 -120M-104 -190Q0 -222 104 -190', 6, LODENTIEF); }
    for (const q of [-1, 1]) { g.save(); g.scale(q, 1); flaechig('M52 -112L128 -206Q142 -212 146 -194L160 -56Z', ORANGE); flaechig('M84 -118L124 -168L136 -84Z', ROSA, null, 0); g.restore(); }
    flaechig('M-168 -20C-172 -112 -96 -146 0 -146C96 -146 172 -112 168 -20C166 78 90 122 0 122C-90 122 -166 78 -168 -20Z', ORANGE);
    linie(`${hut ? '' : 'M-26 -138V-92M0 -142V-80M26 -138V-92'}M-160 -8H-122M-156 26H-120M160 -8H122M156 26H120`, 12, DUNKEL); if (hut) flaechig('M-176 -70Q-150 -128 0 -140Q150 -128 176 -70Q186 -46 160 -50Q0 -112 -160 -50Q-186 -46 -176 -70Z', LODENTIEF);
    for (const q of [-1, 1]) { const ax = q * 70 + blick[0] * 12, ay = 4 + blick[1] * 12; if (zu > .8) linie(`M${q * 70 - 26} 6Q${q * 70} ${froh ? -20 : 26} ${q * 70 + 26} 6`, 9); else { g.fillStyle = TINTE; g.beginPath(); g.ellipse(ax, ay, 25, 33 * (1 - zu), 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ax - 8, ay - 12 * (1 - zu), 9, 0, TAU); g.arc(ax + 9, ay + 11 * (1 - zu), 4.5, 0, TAU); g.fill(); } g.fillStyle = 'rgba(240,90,90,.42)'; g.beginPath(); g.ellipse(q * 112, 50, 24, 15, 0, 0, TAU); g.fill(); linie(`M${q * 122} 40L${q * 214} 28M${q * 122} 56L${q * 210} 66`, 5); }
    flaechig('M-16 38H16L0 56Z', ROSA, null, 5); linie(froh ? 'M-34 60Q-16 86 0 60Q16 86 34 60' : 'M-24 66Q-12 80 0 60Q12 80 24 66', 7); g.restore();
    if (arm) { const [ax, ay] = arm, sx = -108, sy = 214, wx = ax - sx, wy = ay - sy, l = Math.hypot(wx, wy); g.save(); g.translate(sx, sy); g.rotate(Math.atan2(wy, wx)); const arm2 = new Path2D(`M-10 -38H${l - 12}A38 38 0 0 1 ${l - 12} 38H-10`); g.fillStyle = ORANGE; g.beginPath(); g.arc(-8, 0, 38, 0, TAU); g.fill(); flaechig(arm2, ORANGE); for (let i = 70; i < l - 90; i += 84) linie(`M${i} -34V-8M${i + 26} 34V10`, 11, DUNKEL); linie(`M${l - 2} -14H${l + 20}M${l - 2} 10H${l + 22}`, 6); g.restore(); }
    g.restore();
  };
  const tasse = (x, y, w, heil = 1) => { g.save(); g.translate(x, y); g.rotate(w); if (heil) { linie('M62 -92Q118 -96 116 -58Q112 -22 58 -30', 17); linie('M62 -92Q118 -96 116 -58Q112 -22 58 -30', 5, WEISS); flaechig('M-66 -126H66L56 -6Q54 0 46 0H-46Q-54 0 -56 -6Z', WEISS, null, 9); g.fillStyle = ROT; g.fill(new Path2D('M0 -34C-34 -58 -40 -74 -28 -86C-18 -95 -6 -90 0 -78C6 -90 18 -95 28 -86C40 -74 34 -58 0 -34Z')); } g.restore(); };
  const tisch = (links = 150) => { flaechig(`M${links} ${TISCH}H${W + 40}V${TISCH + 56}H${links}Z`, BLAU, blaupunkt); };
  const ring = (x, y, r) => { g.fillStyle = punkte; g.beginPath(); g.arc(x, y, r, 0, TAU); g.arc(x, y, r * .5, 0, TAU, true); g.fill(); g.strokeStyle = GELB; g.lineWidth = 8; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); };
  const stern = (x, y, r, f, n = 13, w = 0) => { const p = new Path2D(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI + w, q = i % 2 ? r * .7 : r; p.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } p.closePath(); flaechig(p, f, null, 9); };

  const hook = F.satz(cfg.hook, 122, 850, 290, L), pb = kommissar ? P.passt(390, 560) : P.passt(330, 470), ph = pb * P.v, PX = kommissar ? 266 : 236, kopf = [668, 996], K = .98, fallt = z.lage - 1.05, zeilen = cfg.zeilen.map((q, i) => [q, [1.05, 2.05, 3.2][i]]), stempel = z.urteil + .35, PY = TISCH + 4 - ph / 2, schatten = P.umrissPfad(pb);
  const druck = kommissar && P.raster(P.passt(250, 280), { zelle: 9, winkel: .4, farbe: TINTE, voll: .8, ton: { ausgleich: .6 } });
  if (kommissar) { F.klang(.35, 'wisch', .7); F.klang(1.05, 'glanz', .5); F.klang(1.9, 'tick', .6); F.klang(z.lage - .5, 'wisch', .5); } else { F.klang(.3, 'surren', .25); F.klang(fallt, 'wisch', .7); F.klang(fallt + .62, 'platsch', 1); F.klang(fallt + .66, 'kling', .8); } F.klang(z.lage, 'papier', .9); zeilen.forEach(([, a]) => F.klang(z.lage + a, 'kratz', .6)); F.klang(stempel, 'stempel', 1.2); for (let i = 0; i < 9; i++) { const a = z.eins + .55 + i * 1.5; if (a < z.ende - .6) { if (kommissar) F.klang(a + .35, 'pop', .45); else { F.klang(a, 'klick', .8); F.klang(a + .03, 'whoosh', .7); } } } F.klang(z.ende + .3, 'stempel', .6);
  // Bahn der Scheibe: vom Gerät links im Bogen über den Kopf
  const flug = (t) => { const u = ((t - z.eins - .55) % 1.5) / 1.1; if (kommissar || t < z.eins + .55 || u > 1) return null; return [lerp(236, 1120, u), TISCH - ph - 40 - Math.sin(u * Math.PI * .86) * 330 + u * 120, u]; };

  /** Wo die Lupe gerade hinwill: der Reihe nach zu den ersten drei Teilen des Produkts. */
  const ziele = cfg.teile.slice(0, 3).map(([a, b]) => [PX + pb * (a / 100 - .5), PY + ph * (b / 100 - .5)]), wohin = (t) => { const q = clamp((t - 1.2) / 1.1, 0, ziele.length - 1), n = Math.floor(q), p = E.beide(clamp((q - n) * 2.2)), [a, b] = [ziele[n], ziele[Math.min(n + 1, ziele.length - 1)]]; return [lerp(a[0], b[0], p) + 8 * Math.sin(t * 2.1), lerp(a[1], b[1], p) + 8 * Math.cos(t * 1.7)]; };
  const zpx = Math.min(...zeilen.map(([q]) => F.passend(q, 66, 690, A)));
  /** Lupe: innen das echte Foto, etwas größer. Der Griff zeigt zur Schulter, zurück kommt die Pfote im Feld der Katze. */
  const lupe = (t) => {
    const u = E.beide(seg(t, .25, 1)), r = 112, [zx, zy] = wohin(t), x = lerp(500, zx, u), y = lerp(1130, zy, u), w = Math.atan2(1220 - y, 590 - x), c = Math.cos(w), n = Math.sin(w), m = 1.3;
    linie(`M${x + c * r} ${y + n * r}L${x + c * (r + 96)} ${y + n * (r + 96)}`, 40); linie(`M${x + c * (r + 14)} ${y + n * (r + 14)}L${x + c * (r + 90)} ${y + n * (r + 90)}`, 22, ROT);
    g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); g.fillStyle = WEISS; g.fill(); P.zeig(x + (PX - x) * m, y + (PY - y) * m, pb * m); g.restore();
    g.strokeStyle = TINTE; g.lineWidth = 26; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.strokeStyle = GELB; g.lineWidth = 11; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 10; g.beginPath(); g.arc(x, y, r - 26, 3.5, 4.4); g.stroke();
    return [x, y, [(x + c * (r + 80) - kopf[0]) / K, (y + n * (r + 80) - kopf[1]) / K]];
  };
  /** Der Verdächtige: nur ein dunkler Umriss mit Rasterpunkten. */
  const umriss = (a) => { g.save(); g.globalAlpha = a; g.translate(PX - pb / 2, PY - ph / 2); g.lineJoin = 'round'; g.strokeStyle = WEISS; g.lineWidth = 22; g.stroke(schatten); g.fillStyle = TINTE; g.fill(schatten, 'evenodd'); g.fillStyle = blaupunkt; g.fill(schatten, 'evenodd'); g.restore(); };

  return (t) => {
    g.drawImage(blatt, 0, 0);
    if (kommissar && t < z.lage + .3) {
      ring(kopf[0], kopf[1] + 40, 330); tisch(60); umriss(1);
      const wo = wohin(t), zu = (t % 2.3) > 2.15 ? 1 : 0, katzig = (arm) => katze(...kopf, K, { arm, blick: [clamp((wo[0] - kopf[0]) / 420, -1, 1), clamp((wo[1] - kopf[1]) / 360, -1, 1)], zu, neig: -.05 + .04 * Math.sin(t * 1.6) });
      g.save(); g.globalAlpha = 0; const [, , pfote] = lupe(t); g.restore(); katzig(pfote); tisch(60); umriss(1); lupe(t);
      for (let i = 0; i < 3; i++) { const p = E.feder(seg(t, .5 + i * .4, .9 + i * .4)); if (p > 0) F.text('?', [470, 420, 516][i], [800, 700, 660][i] + 8 * Math.sin(t * 3 + i), [120, 90, 74][i] * p, { ...L, an: 'm', f: [ROT, BLAU, GELB][i], k: [TINTE, 10], dreh: [-.15, .1, .2][i], deko: true }); }
      const a = 1 - seg(t, z.lage - .05, z.lage + .2); hook.zl.forEach((s, i) => F.text(s, 58, 288 + hook.px * .84 + i * hook.px * 1.04, hook.px, { ...L, f: TINTE, a }));
    } else if (t < z.lage + .3) { // Tatort
      const reich = E.beide(seg(t, .35, 1.25)), schub = E.ein(seg(t, 1.35, fallt)), bei = seg(t, fallt, fallt + .62), tx = lerp(268, 150, schub), pfote = [lerp(-120, (tx + 118 - kopf[0]) / K, reich), 250];
      ring(kopf[0], kopf[1] + 40, 330); katze(...kopf, K, { arm: t < fallt + .3 ? pfote : [lerp(pfote[0], -90, E.beide(seg(t, fallt + .3, fallt + .7))), 250], blick: t < fallt ? [lerp(0, -.9, reich) * (1 - seg(t, 1.2, 1.4)), 0] : [0, 0], zu: seg(t, fallt + .5, fallt + .6) - seg(t, fallt + .75, fallt + .85), neig: .05 * Math.sin(t * 1.6) });
      if (!bei) { tisch(); if (schub < .6) for (let i = 0; i < 3; i++) { const p = new Path2D(); for (let k = 0; k < 14; k++) p.lineTo(tx - 26 + i * 26 + 9 * Math.sin(k * .55 + t * 5 + i), TISCH - 146 - k * 7); linie(p, 6, '#8D8577'); } tasse(tx, TISCH, -.1 * schub); }
      else { tasse(lerp(150, 70, bei), TISCH + bei * bei * 340, -bei * 2.6, bei < 1); tisch(); if (bei >= 1) { const p = E.aus(seg(t, fallt + .62, fallt + .9)); stern(170, 1500, 190 * p, GELB); F.text('KLIRR!', 170, 1524, 84 * p, { ...L, an: 'm', f: ROT, k: [TINTE, 12], dreh: -.14, deko: true }); for (let i = 0; i < 9; i++) { const w = -.3 - i * .32, q = 90 + 260 * p + i % 3 * 40; g.save(); g.translate(170 + Math.cos(w) * q, 1480 + Math.sin(w) * q + 160 * p * p); g.rotate(i + p * 5); flaechig('M-20 -14L18 -20L22 12L-12 20Z', WEISS, null, 6); g.restore(); } } }
      const a = 1 - seg(t, z.lage - .05, z.lage + .2); hook.zl.forEach((s, i) => F.text(s, 58, 288 + hook.px * .84 + i * hook.px * 1.04, hook.px, { ...L, f: TINTE, a }));
    }
    const akte = E.wucht(seg(t, z.lage, z.lage + .5)), weg = E.beide(seg(t, z.eins - .3, z.eins + .15));
    if (akte > 0 && weg < 1) {
      g.save(); g.translate(478, 900 + (1 - akte) * 1500 - weg * 1700); g.rotate(-.025 + .008 * Math.sin(t * 1.3));
      flaechig('M-420 -520H-120L-80 -580H200L236 -520H420V600H-420Z', '#E0B36A', null, 9); g.save(); g.rotate(.02); g.fillStyle = WEISS; g.fillRect(-376, -470, 752, 1010); linie('M-376 -470H376V540H-376Z', 6); F.text(cfg.akte, -336, -366, F.passend(cfg.akte, 100, 672, L), { ...L, f: TINTE }); g.fillStyle = TINTE; g.fillRect(-336, -340, 672, 8);
      g.fillStyle = '#CFE0F2'; g.fillRect(-336, -300, 300, 340); linie('M-336 -240H-36M-336 -180H-36M-336 -120H-36M-336 -60H-36', 4, '#8FAFD0'); g.save(); g.beginPath(); g.rect(-336, -300, 300, 340); g.clip(); if (kommissar) { g.fillStyle = WEISS; g.fillRect(-336, -300, 300, 340); g.drawImage(druck, -186 - druck.width / 2, -130 - druck.height / 2); } else katze(-186, -80, .68, { zu: ((t * .7) % 1) > .92 ? 1 : 0, blick: [Math.sin(t * 1.1) * .5, 0] }); g.restore(); linie('M-336 -300H-36V40H-336Z', 9);
      F.text(cfg.nr, 0, -236, 56, { ...A, f: TINTE }); cfg.angaben.forEach(([a, b], i) => { F.text(a, 0, -160 + i * 130, 44, { ...A, f: '#6B645A' }); F.text(b, 0, -106 + i * 130, F.passend(b, 52, 336, A), { ...A, f: TINTE }); });
      zeilen.forEach(([s, ab], i) => { const n = Math.floor(clamp((t - z.lage - ab) / .5) * s.length); if (n > 0) F.text(s.slice(0, n), -336, 146 + i * 92, zpx, { ...A, f: i === 2 ? ROT : TINTE }); }); const q = seg(t, stempel - .16, stempel); if (q > 0) { g.save(); g.translate(20, 446); g.rotate(-.08); const k = lerp(2.4, 1, E.ein(q)); g.scale(k, k); g.globalAlpha = q * .94; const s = cfg.stempel, b = F.breite(s, 84, L); g.fillStyle = WEISS; g.fillRect(-b / 2 - 26, -68, b + 52, 128); linie(`M${-b / 2 - 26} -68H${b / 2 + 26}V60H${-b / 2 - 26}Z`, 12, ROT); F.text(s, 0, 32, 84, { ...L, an: 'm', f: ROT }); g.restore(); } g.restore();
      g.restore();
    }
    if (t >= z.eins - .1) {
      const schluss = E.beide(seg(t, z.ende - .1, z.ende + .45)), raus = 1 - seg(t, z.ende - .2, z.ende), da = E.feder(seg(t, z.eins - .05, z.eins + .5)), f = flug(t);
      if (schluss < 1) { g.save(); g.globalAlpha = Math.min(1, da * 1.5) * (1 - schluss); ring(kopf[0], kopf[1] + 40, 330); const bl = f ? [clamp((f[0] - kopf[0]) / 300, -1, 1), clamp((f[1] - kopf[1]) / 260, -1, .6)] : [-.7, .1], hieb = f ? Math.sin(clamp((f[2] - .3) / .45) * Math.PI) : 0; katze(kopf[0], kopf[1] - 40 * hieb, K, { blick: bl, neig: bl[0] * .1, froh: 1, arm: kommissar ? [(PX + pb * .16 - kopf[0]) / K, (PY - ph * .5 + Math.min(60, ph * .3) - 46 * Math.abs(Math.sin(t * 3.4)) - kopf[1]) / K] : hieb > .05 ? [bl[0] * 190 - 60, lerp(180, -250, hieb)] : [-80, 250] }); g.restore();
        g.save(); g.globalAlpha = 1 - schluss; tisch(60); g.restore(); }
      const k = lerp(1, Math.min(1.75, 640 / ph, 600 / pb), schluss), px = lerp(PX, 470, schluss), py = lerp(TISCH + 4 - ph / 2, 640, schluss); if (schluss > 0) { g.save(); g.fillStyle = BLAU; g.beginPath(); g.arc(470, 640, 350 * schluss, 0, TAU); g.fill(); g.fillStyle = blaupunkt; g.fill(); g.restore(); }
      const ruck = f ? Math.exp(-f[2] * 14) : 0; P.zeig(px, py + (1 - da) * 500 + ruck * 10 * (1 - schluss), pb * k, { dreh: -.05 * ruck });
      if (f && raus > 0) { g.save(); g.globalAlpha = raus; g.translate(f[0], f[1]); g.rotate(-.15 + f[2] * .5); for (let i = 1; i < 4; i++) { linie(`M${-70 - i * 26} ${-14 + i * 9}h-46`, 6, '#8D8577'); } flaechig('M-62 0A62 22 0 1 0 62 0A62 22 0 1 0 -62 0Z', ROSA, null, 8); linie('M-24 0A24 8 0 1 0 24 0A24 8 0 1 0 -24 0Z', 5); g.restore(); }
      if (raus > 0) { if (t < z.zwei) { const q = F.satz(cfg.urteil, 100, 850, 230, L); q.zl.forEach((s, i) => F.text(s, 58, 306 + q.px * .84 + i * q.px * 1.06, q.px, { ...L, f: ROT, a: raus * seg(t, z.eins + .1, z.eins + .3) })); }
        else cfg.fakten.slice(0, 3).forEach((s, i) => { const ab = z.zwei + .1 + i * .5, p = E.feder(seg(t, ab, ab + .4)); if (p <= 0) return; const px2 = F.passend(s, 60, 720, A), b = F.breite(s, px2, A) + 56; g.save(); g.globalAlpha = raus; g.translate(58, 330 + i * 92); g.rotate([-.012, .01, -.006][i]); g.scale(p, p); flaechig(`M0 -40H${b}V40H0Z`, [WEISS, GELB, WEISS][i], null, 6); F.text(s, 28, px2 * .32, px2, { ...A, f: TINTE }); g.restore(); }); }
      if (t >= z.ende) { katze(860, 1500 + (1 - schluss) * 300, .62, { zu: 1, froh: 1, neig: .04 * Math.sin(t * 2), tief: 900 }); F.tafel(t, { ab: z.ende + .2, x: 58, y: 1156, u: 1506, b: 620, name: { ...A, px: 56, f: TINTE }, preis: { ...L, px: 176, f: ROT, k: [TINTE, 14] }, knopf: { ...L, px: 54, bg: TINTE, f: WEISS, r: 0 }, versand: { ...A, px: 38, f: TINTE } }); }
    }
    F.kennung({ ...A, px: 30, r: 0, hoch: .28, voll: [TINTE, WEISS], leer: [WEISS, TINTE, TINTE], linie: 4 });
  };
}
