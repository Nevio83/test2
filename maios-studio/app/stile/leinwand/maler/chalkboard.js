// Kreidetafel: eine kurze Stunde in drei Zeichnungen. Drei Produkte haben eigene Zeichnungen, bei allen anderen entsteht das Produkt selbst aus Kreide:
// erst der Umriss, dann die Teile, dann eine Rechnung oder drei Schritte. Alles, was Kreide ist, bekommt auf einer eigenen Ebene Körnung wie auf Schiefer.

import { W, H, E, seg, clamp, lerp, TAU, gemalt, flaeche, wuerfel } from '../film.js';
import { zuege, zeichne } from '../form.js';
import { produkt } from '../produkt.js';

const WEISS = '#F3F1E7', ORANGE = '#FF9F57', GELB = '#FFE07A', BLAU = '#9FD8EE', ROSA = '#FF9DB4';

export async function baue(F) {
  await F.schriften({ Kopf: 'caveat-brush-400', Hand: ['patrick-hand-400', '400'] });
  const { cfg, g, z } = F, P = await produkt(F), K = { s: 'Kopf', g: 400 }, N = { s: 'Hand', g: 400 }, r = wuerfel(F.saat + 9);
  const tafel = gemalt(W, H, (q) => { const v = q.createRadialGradient(500, 820, 100, 540, 960, 1200); v.addColorStop(0, '#2B5141'); v.addColorStop(.65, '#1F3D31'); v.addColorStop(1, '#142A21'); q.fillStyle = v; q.fillRect(0, 0, W, H); q.lineCap = 'round'; for (let i = 0; i < 46; i++) { const x = r() * W, y = r() * H, w = r.von(-.5, .5); q.strokeStyle = `rgba(235,240,230,${r.von(.008, .03)})`; q.lineWidth = r.von(60, 170); q.beginPath(); q.moveTo(x - 300 * Math.cos(w), y - 300 * Math.sin(w)); q.quadraticCurveTo(x, y + r.von(-90, 90), x + 300 * Math.cos(w), y + 300 * Math.sin(w)); q.stroke(); } for (let i = 0; i < 1500; i++) { q.fillStyle = `rgba(240,240,230,${r.von(.03, .13)})`; q.fillRect(r() * W, r() * H, r.von(1, 3), r.von(1, 3)); } });
  // Körnung: Löcher, durch die der Schiefer scheint
  const korn = gemalt(540, 960, (q) => { const d = q.createImageData(540, 960), w = wuerfel(3), a = d.data; const grob = Array.from({ length: 136 * 242 }, () => w()); for (let y = 0; y < 960; y++) for (let x = 0; x < 540; x++) { const n = grob[(y >> 2) * 136 + (x >> 2)] * .5 + w() * .62; a[(y * 540 + x) * 4 + 3] = clamp((n - .5) * 3.1) * 235; } q.putImageData(d, 0, 0); });
  const ebene = flaeche(W, H), k = ebene.getContext('2d'); k.lineCap = k.lineJoin = 'round';
  let deck = 1; const lager = new Map(), zug = (d) => { if (!lager.has(d)) { const l = zuege(d); lager.set(d, { l, ganz: l.reduce((s, q) => s + q.lang, 0) }); } return lager.get(d); };
  /** Kreidestrich, von p = 0 bis 1 gezogen; doppelt gemalt, damit er in der Mitte satter ist. */
  const strich = (d, p = 1, f = WEISS, lw = 11) => { if (p <= 0) return; const { l, ganz } = zug(d); let rest = ganz * clamp(p); for (const [b, a] of [[lw, .8], [lw * .55, 1]]) { rest = ganz * clamp(p); k.strokeStyle = f; k.globalAlpha = a * deck; k.lineWidth = b; for (const q of l) { if (rest <= 0) break; k.beginPath(); q.pfad(k, 0, Math.min(rest, q.lang)); k.stroke(); rest -= q.lang; } } k.globalAlpha = 1; };
  const schraffe = (d, p, f, abstand = 16) => { if (p <= 0) return; k.save(); k.clip(new Path2D(d)); k.strokeStyle = f; k.globalAlpha = .75; k.lineWidth = 8; k.beginPath(); for (let i = -90; i < 90 * (p * 2 - 1); i++) { k.moveTo(i * abstand - 700, -800); k.lineTo(i * abstand + 700, 800); } k.stroke(); k.restore(); };
  const wort = (s, x, y, px, f = WEISS, p = 1, o = {}) => { if (p > 0) F.text(s, x, y, px, { ...N, f, ziel: k, melden: true, lauf: undefined, a: clamp(p * 1.2), ...o }); }, bei = (x, y, s, tu) => { k.save(); k.translate(x, y); k.scale(s, s); tu(); k.restore(); };
  const kreis = (x, y, q) => `M${x + q} ${y}A${q} ${q} 0 1 1 ${x + q - .1} ${y - .6}`;

  // Drei Zeichnungen je Produkt. n = Schritt 0–2, p = Fortschritt, t = Zeit. Feld: x −430…430, y −380…380
  const BRILLE = `${kreis(-150, 60, 96)}${kreis(110, 60, 96)}M-54 46Q-20 14 14 46M206 40L330 -20Q356 -30 350 4M-246 40L-300 10`, ZAHN = (x) => `M${x - 150} -120Q${x - 160} -230 ${x - 70} -214Q${x} -186 ${x + 70} -214Q${x + 160} -230 ${x + 150} -120Q${x + 128} 60 ${x + 92} 240M${x - 150} -120Q${x - 128} 60 ${x - 92} 240`;
  const bild = {
    91: (n, p, t) => {
      strich('M-380 -170V210Q-380 250 -340 250H340Q380 250 380 210V-170', n ? 1 : p * 1.6); strich('M-372 -90Q-330 -112 -290 -90T-208 -90T-126 -90T-44 -90T38 -90T120 -90T202 -90T284 -90T370 -90', n ? 1 : (p - .3) * 2, BLAU, 8);
      strich(BRILLE, n ? 1 : (p - .5) * 2.2, n === 2 ? GELB : WEISS); const schmutz = n === 2 ? 1 - seg(p, .3, .95) : 1; if (n || p > .8) for (let i = 0; i < 14; i++) { const w = i * 2.4, q = 26 + (i * 13) % 58, x = (i % 2 ? 110 : -150) + Math.cos(w) * q, y = 60 + Math.sin(w) * q, weg = (1 - schmutz) * (180 + i * 12); if (n < 2 || schmutz > .02) { k.fillStyle = ORANGE; k.globalAlpha = n === 2 ? schmutz : 1; k.beginPath(); k.arc(x + Math.cos(w) * weg * .4, y - weg, 9, 0, TAU); k.fill(); k.globalAlpha = 1; } }
      if (n >= 1) { for (let i = 0; i < 4; i++) { const u = (t * .7 + i / 4) % 1; k.globalAlpha = (1 - u) * .95; k.strokeStyle = GELB; k.lineWidth = 9; k.beginPath(); k.arc(0, 330, 90 + u * 380, -Math.PI * .76, -Math.PI * .24); k.stroke(); k.globalAlpha = 1; } }
      if (n === 2) for (let i = 0; i < 26; i++) { const u = (t * 1.1 + i * .137) % 1, x = -270 + (i * 97) % 520, y = 150 - (i * 61) % 180; k.strokeStyle = BLAU; k.lineWidth = 6; if (u < .7) { k.beginPath(); k.arc(x, y, 4 + 20 * u, 0, TAU); k.stroke(); } else { const q = (u - .7) / .3; k.globalAlpha = 1 - q; k.beginPath(); for (let j = 0; j < 6; j++) { const w = j * TAU / 6; k.moveTo(x + Math.cos(w) * (18 + 10 * q), y + Math.sin(w) * (18 + 10 * q)); k.lineTo(x + Math.cos(w) * (28 + 22 * q), y + Math.sin(w) * (28 + 22 * q)); } k.stroke(); k.globalAlpha = 1; } }
    },
    77: (n, p, t) => {
      const waage = 'M-330 200H330L300 300H-300ZM-250 200V176H250V200', schuessel = 'M-210 -20H210Q196 160 60 172H-60Q-196 160 -210 -20Z', mehl = 'M-178 -22Q-120 -150 0 -176Q120 -150 178 -22Z', fall = n === 2 ? p : 1, zahl = n === 0 ? '?' : n === 1 ? (p > .62 ? '0 g' : '? g') : `${Math.round(125 * E.beide(seg(p, .2, .8)))} g`;
      strich(waage, n ? 1 : p * 1.8); if (n === 0) { strich(schuessel, (p - .35) * 2.6, BLAU); strich(mehl, (p - .55) * 2.6, WEISS); schraffe(mehl, seg(p, .75, 1), WEISS, 20); } else { strich(schuessel, n === 1 ? p * 2.6 : 1, BLAU); if (n === 2) { k.save(); k.translate(0, -20); k.scale(1, clamp(E.beide(seg(fall, .2, .8)), .02, 1)); k.translate(0, 20); strich(mehl, 1, WEISS); schraffe(mehl, 1, WEISS, 20); k.restore(); if (p > .1 && p < .85) { k.fillStyle = WEISS; for (let i = 0; i < 40; i++) { const u = (t * 2 + i / 40) % 1; k.beginPath(); k.arc(-26 + (i * 17) % 52, lerp(-380, -60, u), 7, 0, TAU); k.fill(); } } } }
      if (n === 1 && p > .5) { const q = seg(p, .5, .62); strich('M196 252l0 -1', 1, ORANGE, 44); if (q < 1) strich(kreis(196, 252, 30 + 60 * q), 1, ORANGE, 7); wort('Tara', 196, 366, 62, ORANGE, seg(p, .45, .6), { an: 'm' }); }
      wort(zahl, -10, 276, 84, GELB, n || p > .4 ? 1 : 0, { an: 'm' });
    },
    84: (n, p, t) => {
      strich(ZAHN(-172), n ? 1 : p * 1.7); strich(ZAHN(172), n ? 1 : (p - .2) * 1.7); const raus = n === 2 ? E.ein(seg(p, .45, .8)) : 0; if (n || p > .75) { k.fillStyle = ORANGE; k.save(); k.translate(-6 + raus * 40, -30 + raus * 460); k.rotate(.4 + raus * 6); k.beginPath(); k.ellipse(0, 0, 20, 34, 0, 0, TAU); k.fill(); k.restore(); }
      if (n === 1) { const x = -260 + 480 * (.5 - .5 * Math.cos(t * 3.4)); k.save(); k.translate(x * .7, -250); strich('M-150 -90H420M-150 -60H420M-150 -90V-60', 1, BLAU); for (let i = 0; i < 9; i++) strich(`M${-140 + i * 34} -58V0`, 1, BLAU, 10); k.restore(); wort('passt nicht rein', 0, 340, 66, ORANGE, seg(p, .4, .6), { an: 'm' }); }
      if (n === 2) { k.strokeStyle = BLAU; k.lineWidth = 9; const l = E.aus(seg(p, .12, .4)); for (let i = -2; i <= 2; i++) { k.setLineDash([46, 20]); k.lineDashOffset = -t * 620 - i * 20; k.beginPath(); k.moveTo(i * 6, -370); k.lineTo(i * 4 - 4, -370 + 700 * l); k.stroke(); } k.setLineDash([]); if (l >= 1) for (let i = 0; i < 10; i++) { const u = (t * 1.6 + i / 10) % 1, w = -.5 - (i % 5) * .5; k.fillStyle = BLAU; k.globalAlpha = 1 - u; k.beginPath(); k.arc(Math.cos(w) * 200 * u, 320 + Math.sin(w) * 90 * u + 90 * u * u, 8, 0, TAU); k.fill(); } k.globalAlpha = 1; }
    }
  }[cfg.eigen];

  // Für alle anderen: das Produkt selbst als Kreidezeichnung. Feld in Bildpunkten, x 58…918, y 640…1450
  const kreide = (liste, p, f, lw) => { if (p <= 0) return; for (const [b, a] of [[lw, .8], [lw * .55, 1]]) { k.strokeStyle = f; k.globalAlpha = a; k.lineWidth = b; zeichne(k, liste, clamp(p), 1); } k.globalAlpha = 1; };
  const zb = P.passt(560, 660), zh = zb * P.v, zx = 491 - zb / 2, zy = 1050 - zh / 2, Z = P.zeichnung(zb, { viel: .5, min: 30, hoechstens: 34, sigma: 2.4 }), mb = P.passt(420, 250), M = P.zeichnung(mb, { viel: .36, min: 60, hoechstens: 12, sigma: 2.6 }), mini = (x, y, p) => { k.save(); k.translate(x, y); kreide(M.aussen, p * 1.6, GELB, 9); kreide(M.innen, p * 2 - 1, GELB, 5); k.restore(); };
  const hoehe = (s) => { const q = F.satz(s, 96, 850, 300, N); return 330 + q.zl.length * q.px * 1.06; }, teile = cfg.eigen ? [] : P.hinweise(cfg.teile.slice(0, 4).map(([px, py, name], i) => ({ x: zx + zb * px / 100, y: zy + zh * py / 100, name, i })), { x0: zx, y0: zy, b: zb }, { l: 58, r: 918, o: hoehe(cfg.tafel[0]) + 24, u: 1452 }, (n) => [F.breite(n, 58, N), 62]);
  const frei = (n, p) => {
    if (n < 2) {
      k.save(); k.translate(zx, zy); kreide(Z.aussen, n ? 1 : p * 1.25, WEISS, 11); if (n) kreide(Z.innen, p * 2.4, WEISS, 6); k.restore();
      if (!n) { const q = E.feder(seg(p, .66, .92)); if (q > 0) F.text('?', 491 + (zb < 260 ? zb / 2 + 130 : 0), 1050 + 118 * q - (zh < 260 ? zh / 2 + 170 : 0), 330 * q, { ...K, f: ORANGE, ziel: k, an: 'm', deko: true, dreh: -.06 }); }
      else teile.forEach((q) => { const u = seg(p, .3 + q.i * .13, .42 + q.i * .13); if (u <= 0) return; strich(kreis(q.x, q.y, 15), u * 2, ORANGE, 7); strich(`M${q.x} ${q.y}L${q.ex} ${q.ey}`, u, ORANGE, 6); wort(q.name, q.tx, q.ty + 48, 58, GELB, seg(u, .4, 1)); });
      return;
    }
    const oben = hoehe(cfg.tafel[1]) + 44, z3 = Math.min(150, (1130 - oben) / 3);
    if (cfg.bild === 'schritte') cfg.schritte.slice(0, 3).forEach((s, i) => { const u = seg(p, .06 + i * .2, .24 + i * .2), y = oben + z3 * (i + .5); strich(kreis(112, y, 44), u * 2, ORANGE, 8); wort(String(i + 1), 112, y + 25, 74, WEISS, u * 2 - .6, { an: 'm' }); wort(s, 190, y + 25, F.passend(s, 80, 720, N), WEISS, u * 2 - .8); });
    else {
      cfg.zahlen.slice(0, 3).forEach(([a, b, c], i) => { const u = seg(p, .06 + i * .2, .2 + i * .2), y = oben + z3 * (i + .5), kopf = `${a} ${b}`, px = F.passend(kopf, 96, 400, K), l = F.breite(kopf, px, K); if (i) strich(`M66 ${y}h52M92 ${y - 26}v52`, u * 2, ORANGE, 9); wort(kopf, 150, y + 30, px, GELB, u * 2, K); wort(c, 150 + l + 26, y + 27, F.passend(c, 54, 760 - l, N), WEISS, u * 2 - .6); });
      strich(`M66 1140Q480 1130 906 1142`, seg(p, .62, .72), WEISS, 8);
    }
    const u = seg(p, .7, .96); strich('M70 1286h70M70 1318h70', u * 3, ORANGE, 10); mini(200, 1302 - mb * P.v / 2, u);
  };

  const hook = F.satz(cfg.hook, 128, 850, 300, K), pb = P.passt(620, 580), ph = pb * P.v, schritte = [['haken', 'eins'], ['eins', 'zwei'], ['zwei', 'da']];
  for (let i = 0; i < 9; i++) F.klang(.15 + i * .28, 'stift', .5); for (const s of ['eins', 'zwei']) { F.klang(z[s], 'wisch', .7); for (let i = 1; i < 6; i++) F.klang(z[s] + i * .3, 'stift', .5); } F.klang(z.da, 'wisch', .8); F.klang(z.da + .3, 'plopp', .8); cfg.fakten.slice(0, 3).forEach((_, i) => F.klang(z.da + 1 + i * .55, 'stift', .8)); F.klang(z.ende + .2, 'stift', .7);

  return (t) => {
    g.drawImage(tafel, 0, 0); k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-over'; k.globalAlpha = 1; k.clearRect(0, 0, W, H); const w = Math.floor(t * 10); k.translate(((w * 7) % 3 - 1) * .7, ((w * 5) % 3 - 1) * .7);
    const schluss = E.beide(seg(t, z.ende - .1, z.ende + .4)), raus = 1 - seg(t, z.ende - .2, z.ende);
    if (t < z.da + .25) { const n = t < z.eins ? 0 : t < z.zwei ? 1 : 2, [a, b] = schritte[n].map((s) => z[s]), p = clamp((t - a) / (Math.min(b - a, 4.6) * .82) + (n ? 0 : .34)), weg = seg(t, z.da - .05, z.da + .25); k.save(); if (weg > 0) { k.beginPath(); k.rect(W * weg, 0, W, H); k.clip(); }
      if (n === 0) hook.zl.forEach((s, i) => F.text(s, 58, 292 + hook.px * .84 + i * hook.px * 1.04, hook.px, { ...K, f: WEISS, ziel: k, melden: true }));
      else { const s = cfg.tafel[n - 1], q = F.satz(s, 96, 850, 300, N); q.zl.forEach((l, i) => wort(l, 58, 296 + q.px * .84 + i * q.px * 1.06, q.px, WEISS, seg(p, .02 + i * .1, .16 + i * .1))); strich(`M58 ${330 + q.zl.length * q.px * 1.06}Q300 ${344 + q.zl.length * q.px * 1.06} ${58 + 560 * clamp(p * 3)} ${328 + q.zl.length * q.px * 1.06}`, seg(p, .2, .4), ORANGE, 8); }
      if (bild) bei(491, 1070, 1, () => bild(n, p, t)); else frei(n, p); for (let i = 0; i < 3; i++) { strich(kreis(400 + i * 90, 1540 - 40, 15), 1, i === n ? GELB : WEISS, 6); if (i <= n) { k.fillStyle = i === n ? GELB : WEISS; k.beginPath(); k.arc(400 + i * 90, 1500, 10, 0, TAU); k.fill(); } } k.restore(); }
    let foto = null;
    if (t > z.da) {
      const p = E.feder(seg(t, z.da + .2, z.da + .75)), zw = (F.zeilen(cfg.ende.name, 64, 850, N).length - 1) * 62, kl = lerp(1, Math.min(1.12, (640 - zw) / ph, 760 / pb), schluss), y = lerp(850, 650 - zw * .4, schluss); foto = [491, y, pb * kl * p]; const rx = Math.min(420, Math.max(pb * kl * .62, 240)), ry = Math.min(360, Math.max(ph * kl * .6, 200));
      let d = ''; for (let i = 0; i <= 44; i++) { const a = -2.2 + i / 44 * TAU * 1.08, q = 1 + .03 * Math.sin(i * .5) + i * .0008; d += `${i ? 'L' : 'M'}${(rx * q * Math.cos(a)).toFixed(1)} ${(ry * q * Math.sin(a)).toFixed(1)}`; } bei(491, y, 1, () => strich(d, seg(t, z.da + .4, z.da + 1), GELB, 10));
      const n = `${cfg.der} ${cfg.wort}`; F.text(n, 58, 388, F.passend(n, 112, 850, K), { ...K, f: WEISS, ziel: k, melden: true, a: raus * seg(t, z.da + .2, z.da + .4) });
      cfg.fakten.slice(0, 3).forEach((s, i) => { const ab = z.da + 1 + i * .55, q = seg(t, ab, ab + .35); if (q <= 0) return; k.save(); deck = raus; strich(`M66 ${1290 + i * 80}l16 18l30 -44`, q * 2, ORANGE, 10); wort(s, 136, 1310 + i * 80, F.passend(s, 66, 700, N), WEISS, q * raus); deck = 1; k.restore(); });
    }
    if (t >= z.ende) F.tafel(t, { ab: z.ende + .15, x: 58, y: 1160, u: 1508, b: 850, name: { ...N, px: 64, f: WEISS }, preis: { ...K, px: 190, f: GELB }, knopf: { ...K, px: 56, bg: ORANGE, f: '#1A3329', r: 14, h: 104 }, versand: { ...N, px: 46, f: WEISS } });
    // Kreide körnen und auf die Tafel
    k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'destination-out'; k.drawImage(korn, (w % 3) * 8 - 16, (w % 2) * 8 - 8, W + 32, H + 16); g.drawImage(ebene, 0, 0);
    if (foto && foto[2] > 0) { g.save(); g.shadowColor = 'rgba(0,16,8,.5)'; g.shadowBlur = 30; g.shadowOffsetY = 14; P.zeig(...foto, { dreh: .012 * Math.sin(t * 1.8) }); g.restore(); }
    F.kennung({ ...N, px: 33, r: 8, voll: [WEISS, '#1F3D31'], leer: ['#1F3D31', WEISS, WEISS], linie: 3 });
  };
}
