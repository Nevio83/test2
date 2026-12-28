// Lexikon-Tafel: Kupferstich auf altem Papier. Die Kamera beginnt nah an den Linien, dann bekommen die Teile Nummern, unten steht die Legende.

import { W, H, E, seg, clamp, lerp, TAU, gemalt, wuerfel } from '../film.js';
import { papier, rand } from '../bild.js';
import { zeichne } from '../form.js';
import { produkt } from '../produkt.js';

const TINTE = '#2B2118', PAPIER = '#E4D3AC', ROT = '#8E2F1B';

export async function baue(F) {
  await F.schriften({ Alt: 'im-fell-english-400', Titel: ['playfair-display-700', '700'], Zahl: ['cinzel-700', '700'] });
  const { cfg, g, z } = F, P = await produkt(F), r = wuerfel(F.saat);
  const b = P.passt(640, 700), h = b * P.v, cx = 491, cy = 880, x0 = cx - b / 2, y0 = cy - h / 2, sch = 2;
  const blatt = gemalt(W, H, (q) => { q.drawImage(papier(PAPIER, { saat: 9, staerke: 1.5, fasern: 1600 }), 0, 0); for (let i = 0; i < 60; i++) { q.fillStyle = `rgba(110,70,20,${r.von(.03, .13)})`; q.beginPath(); q.arc(r() * W, r() * H, r.von(1, 7), 0, TAU); q.fill(); } rand(q, .42, W, H, '92,56,14'); });
  const stich = P.gravur(b * sch, { abstand: 11, winkel: -.35, farbe: TINTE, welle: 90, dick: .8, duenn: .05, kreuz: .42, ton: { ausgleich: .5, relief: .45 } });
  const { aussen, innen } = P.zeichnung(b, { viel: .5, min: 26, hoechstens: 60 });
  const teile = cfg.teile.slice(0, 4).map(([px, py, name], i) => ({ x: x0 + b * px / 100, y: y0 + h * py / 100, name, nr: i + 1 })).sort((a, c) => a.y - c.y).map((q, i) => ({ ...q, nr: i + 1 }));
  for (const q of teile) { q.s = q.x < cx ? 0 : 1; }
  if (teile.every((q) => q.s === teile[0].s)) teile.forEach((q, i) => { q.s = i % 2; });
  for (const s of [0, 1]) teile.filter((q) => q.s === s).forEach((q, i, l) => { q.zy = clamp(q.y - 40 + (i - (l.length - 1) / 2) * 40, y0, y0 + h); if (i && q.zy - l[i - 1].zy < 90) q.zy = l[i - 1].zy + 90; });
  const gross = Math.min(1.15, 700 / h, 780 / b), nahX = teile[0].x, nahY = teile[0].y, farbig = z.ende - .5;
  F.klang(0, 'papier', .6); for (let t = .4; t < z.eins + .6; t += .4) F.klang(t, 'kratz', .16 + r() * .14);
  teile.forEach((_, i) => F.klang(z.eins + .35 + i * .6, 'stift', .6)); F.klang(farbig, 'schimmer', .6); F.klang(z.ende + .35, 'stempel', .7); F.klang(z.zwei, 'papier', .5);

  const rahmen = (a) => { g.save(); g.globalAlpha = a; g.strokeStyle = TINTE; g.lineWidth = 5; g.strokeRect(28, 170, 910, 1376); g.lineWidth = 2; g.strokeRect(40, 182, 886, 1352); g.restore(); };
  return (t) => {
    const zeig = E.sanft(seg(t, -.9, z.eins * .95)), nah = 1 - E.beide(seg(t, z.eins * .45, z.eins + .35)), schluss = E.beide(seg(t, z.ende - .1, z.ende + .6)), k0 = lerp(1, 2.5, nah);
    g.drawImage(blatt, 0, 0); rahmen(1 - nah);
    const k = k0 * lerp(1, gross, schluss) * (1 + .01 * Math.sin(t * .8)), mx = lerp(cx, nahX + 60 * seg(t, 0, z.eins), nah), my = lerp(cy, nahY + 90 * seg(t, 0, z.eins), nah), zy = lerp(lerp(cy, 1060, nah), 660, schluss);
    g.save(); g.translate(491, zy); g.scale(k, k); g.translate(-mx, -my);
    // Der Stich wächst vom ersten Teil aus, der Umriss ist der Schraffur etwas voraus
    const reichweite = Math.hypot(b, h) * 1.05 * zeig, kreis = (q, zack) => { g.beginPath(); for (let i = 0; i <= 56; i++) { const w = i / 56 * TAU, l = q * (1 + (i % 2 ? zack : -zack)); g[i ? 'lineTo' : 'moveTo'](nahX + Math.cos(w) * l, nahY + Math.sin(w) * l); } g.closePath(); g.clip(); };
    g.save(); if (zeig < 1) kreis(reichweite * 1.25 + 60, 0); g.translate(x0, y0); g.strokeStyle = TINTE; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 3.4; zeichne(g, aussen); g.lineWidth = 1.7; zeichne(g, innen); g.restore();
    g.save(); if (zeig < 1) kreis(reichweite, .05); g.imageSmoothingQuality = 'high'; g.drawImage(stich, x0, y0, b, h); g.restore();
    const farbe = E.sanft(seg(t, farbig, farbig + .9));
    if (farbe > 0) { g.save(); g.globalAlpha = farbe; P.zeig(cx, cy, b); g.restore(); }
    // Nummern mit feinen Linien
    teile.forEach((q, i) => {
      const ab = z.eins + .35 + i * .6, p = E.aus(seg(t, ab, ab + .4)), a = 1 - schluss;
      if (p <= 0 || a <= 0) return;
      const tx = q.s ? 872 : 108, ex = q.s ? tx - 30 : tx + 30;
      g.save(); g.globalAlpha = a; g.strokeStyle = TINTE; g.lineWidth = 2.4; g.fillStyle = TINTE;
      g.beginPath(); g.arc(q.x, q.y, 6, 0, TAU); g.fill(); g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(lerp(q.x, ex, p), lerp(q.y, q.zy, p)); g.stroke();
      if (p > .8) { g.fillStyle = '#EFE2C2'; g.beginPath(); g.arc(tx, q.zy, 30, 0, TAU); g.fill(); g.stroke(); F.text(String(q.nr), tx, q.zy + 14, 42, { s: 'Titel', g: 700, f: ROT, an: 'm' }); }
      g.restore();
    });
    g.restore();

    F.kennung({ s: 'Alt', g: 400, px: 34, voll: [TINTE, '#F2E6C8'], leer: ['#EADBB6', TINTE, TINTE], linie: 3, r: 0 });
    const auf = 1 - seg(t, z.eins - .3, z.eins), raus = 1 - seg(t, z.ende - .25, z.ende);
    if (auf > 0) { // Haken groß im Bild, solange die Kamera nah ist
      const px = F.passend(F.zeilen(cfg.hook, 100, 820, { s: 'Titel', g: 700 }), 100, 820, { s: 'Titel', g: 700 });
      g.save(); g.globalAlpha = auf * .9; const v = g.createLinearGradient(0, 230, 0, 680); v.addColorStop(0, 'rgba(228,211,172,0)'); v.addColorStop(.2, 'rgba(228,211,172,.92)'); v.addColorStop(.75, 'rgba(228,211,172,.92)'); v.addColorStop(1, 'rgba(228,211,172,0)'); g.fillStyle = v; g.fillRect(0, 230, W, 450); g.restore();
      F.absatz(cfg.hook, 66, 392, px, 820, { s: 'Titel', g: 700, f: TINTE, a: auf, zeile: 1.08 });
    }
    const kopf = seg(t, z.eins, z.eins + .6);
    if (kopf > 0) {
      const titel = `${cfg.der} ${cfg.wort}.`;
      F.absatz(titel, 491, 356, F.passend(titel, 92, 820, { s: 'Titel', g: 700 }), 840, { s: 'Titel', g: 700, f: TINTE, an: 'm', p: kopf, art: 'tippen', a: raus });
      F.text(`Tafel ${cfg.id}`, 491, 414, 42, { s: 'Alt', kursiv: true, f: TINTE, an: 'm', a: seg(t, z.eins + .4, z.eins + .8) * raus });
    }
    // Legende
    if (raus > 0) teile.forEach((q, i) => {
      const ab = z.eins + .55 + i * .6, p = seg(t, ab, ab + .45), sp = i % 2, x = 76 + sp * 430, y = 1330 + (i >> 1) * 66;
      if (p > 0) { F.text(`${q.nr}`, x, y, 42, { s: 'Titel', g: 700, f: ROT, a: raus }); F.absatz(q.name, x + 40, y, F.passend(q.name, 42, 376, { s: 'Alt' }), 400, { s: 'Alt', f: TINTE, p, art: 'tippen', a: raus }); }
    });
    const satz = seg(t, z.zwei + .1, z.zwei + 1.2);
    if (satz > 0 && raus > 0) { g.save(); g.globalAlpha = raus; g.strokeStyle = TINTE; g.lineWidth = 2; g.beginPath(); g.moveTo(76, 1424); g.lineTo(76 + 814 * E.aus(satz), 1424); g.stroke(); g.restore(); F.absatz(cfg.fakten.slice(0, 2).join(' · '), 491, 1486, F.passend(cfg.fakten.slice(0, 2).join(' · '), 46, 800, { s: 'Alt', kursiv: true }), 860, { s: 'Alt', kursiv: true, f: TINTE, an: 'm', p: satz, a: raus }); }
    if (t >= z.ende) F.tafel(t, { ab: z.ende + .15, an: 'm', x: 483, y: 1118, b: 800, name: { s: 'Alt', g: 400, px: 56, f: TINTE }, preis: { s: 'Zahl', g: 700, px: 164, f: TINTE }, knopf: { s: 'Titel', g: 700, bg: ROT, f: '#FFF4DC', r: 0 }, versand: { s: 'Alt', g: 400, kursiv: true, px: 42, f: TINTE } });
  };
}
