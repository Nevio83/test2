// Drei Druckfarben: Pink, Gelb und Blau, körnig übereinander gedruckt und nie ganz passgenau. Ein Radausflug durch die Stadt oder am Meer, und am
// Horizont geht statt der Sonne das Produkt auf. Bei der Reifenpumpe ist der Reifen platt.

import { W, H, E, seg, clamp, lerp, TAU, flaeche, gemalt, wuerfel } from '../film.js';
import { papier } from '../bild.js';
import { radfahrer } from '../figur.js';
import { produkt } from '../produkt.js';

const INK = { gelb: '#FFDE17', rosa: '#FF4A9C', blau: '#2747D3' }, VERSATZ = { gelb: [-5, 4], rosa: [6, -3], blau: [0, 0] };

export async function baue(F) {
  await F.schriften({ Rund: ['fredoka-600', '600'] });
  const { cfg, g, z } = F, P = await produkt(F), r = wuerfel(F.saat + 4), T = { s: 'Rund', g: 600 }, panne = cfg.szene === 'panne', meer = cfg.szene === 'meer';
  const platte = Object.fromEntries(Object.keys(INK).map((n) => [n, flaeche(W, H).getContext('2d')])), bogen = papier('#FBF5E6', { staerke: .3 });
  const korn = [1, 2, 3].map((s) => gemalt(600, 600, (q) => { const d = q.createImageData(600, 600), zz = wuerfel(s); for (let i = 3; i < d.data.length; i += 4) { const w = zz(); d.data[i] = w < .42 ? 235 * (.42 - w) / .42 : 0; } q.putImageData(d, 0, 0); }));
  const auf = (n, ton, tu) => { const q = platte[n]; q.save(); q.globalAlpha = ton; q.fillStyle = q.strokeStyle = INK[n]; q.lineCap = q.lineJoin = 'round'; tu(q); q.restore(); };
  const mehr = (toene, tu) => { for (const n in toene) auf(n, toene[n], tu); };
  const aus = (tu, namen = Object.keys(INK)) => { for (const n of namen) { const q = platte[n]; q.save(); q.globalCompositeOperation = 'destination-out'; q.fillStyle = q.strokeStyle = '#000'; q.lineCap = q.lineJoin = 'round'; tu(q); q.restore(); } };
  const linie = (q, p, lw) => { q.lineWidth = lw; q.beginPath(); p.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.stroke(); };
  const kreis = (q, x, y, a, b = a) => { q.beginPath(); q.ellipse(x, y, a, b, 0, 0, TAU); q.fill(); };

  // Produkt als Druck in drei Farben
  const pb = P.passt(620, 690), ph = pb * P.v, druck = { rosa: P.raster(pb, { zelle: 9, winkel: .3, farbe: INK.rosa, voll: .95, von: .12, bis: .8, ton: { ausgleich: .6 } }), blau: P.raster(pb, { zelle: 9, winkel: 1.05, farbe: INK.blau, voll: 1.05, von: .38, bis: .95, ton: { ausgleich: .6 } }) }, form = P.umrissPfad(pb);
  // Landschaft, die vorbeizieht
  const baeume = Array.from({ length: 9 }, (_, i) => ({ x: i * 430 + r.von(-60, 60), s: r.von(.75, 1.25), a: r() })), wolken = Array.from({ length: 5 }, (_, i) => ({ x: i * 520, y: r.von(560, 760), s: r.von(.6, 1.1) })), haeuser = Array.from({ length: 26 }, (_, i) => ({ x: i * 92, b: r.von(60, 100), h: r.von(40, 150), t: r() })), halme = Array.from({ length: 70 }, () => [r() * 2400, r.von(1380, 1900), r.von(14, 40)]);
  const boden = 1330, R = 112, bx = 262, steht = panne ? z.lage + 1 : 1e9, strecke = (t) => { const v = 620, b = z.lage, e = steht; if (!panne) return v * t; return t < b ? v * t : t < e ? v * b + v * (t - b) * (1 - (t - b) / (e - b) / 2) : v * b + v * (e - b) / 2; };

  const rad = (q, x, y, dreh, platt = 0) => { // Reifen, unten platt gedrückt
    const y0 = y + platt * R * .3, u = boden - 9; q.lineWidth = 19; q.beginPath(); for (let i = 0; i <= 72; i++) { const w = i / 72 * TAU, k = Math.max(0, Math.sin(w)) ** 6 * platt; q.lineTo(x + Math.cos(w) * R * (1 + k * .55), Math.min(u, y0 + Math.sin(w) * R * .93)); } q.closePath(); q.stroke();
    q.lineWidth = 3.4; for (let i = 0; i < 12; i++) { const w = dreh + i / 12 * TAU; q.beginPath(); q.moveTo(x, y0); q.lineTo(x + Math.cos(w) * R * .82, y0 + Math.sin(w) * R * .82); q.stroke(); } kreis(q, x, y0, 13);
  };
  // Das Produkt geht am Horizont auf: groß, nur in Rasterpunkten
  const hb = P.passt(660, 620), hh = hb * P.v, hoch = (u) => { if (u <= 0) return; const y = lerp(boden + 60, Math.max(boden - 190 - hh, 600), u), x = 600 - hb / 2, k = hb / pb; aus((q) => { q.save(); q.translate(x, y); q.scale(k, k); q.fill(form, 'evenodd'); q.lineWidth = 24; q.lineJoin = 'round'; q.stroke(form); q.restore(); }); for (const n of ['rosa', 'blau']) platte[n].drawImage(druck[n], x, y, hb, hh); };
  const landschaft = (s, auf0 = 0) => {
    auf('gelb', .42, (q) => q.fillRect(-60, -60, W + 120, boden + 60)); for (let i = 0; i < 7; i++) auf('gelb', .7, (q) => q.fillRect(-60, 610 + i * 96 + i * i * 3, W + 120, 34));
    auf('rosa', .95, (q) => kreis(q, 600, 880, 372)); hoch(auf0);
    for (const w of wolken) { const x = ((w.x - s * .06) % 2600 + 2600) % 2600 - 300; aus((q) => { kreis(q, x, w.y, 130 * w.s, 34 * w.s); kreis(q, x + 40 * w.s, w.y - 30 * w.s, 70 * w.s, 40 * w.s); }); }
    if (meer) { // Wasser mit Segelbooten statt Dächern
      aus((q) => q.fillRect(-60, boden - 268, W + 120, 270)); auf('blau', .62, (q) => q.fillRect(-60, boden - 268, W + 120, 270)); aus((q) => { q.lineWidth = 7; for (let i = 0; i < 26; i++) { const x = ((i * 233 - s * .22) % 1700 + 1700) % 1700 - 300, y = boden - 246 + (i * 47) % 130; q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + 30, y - 12, x + 60, y); q.quadraticCurveTo(x + 90, y + 12, x + 120, y); q.stroke(); } }, ['blau']);
      for (let i = 0; i < 3; i++) { const x = ((i * 760 + 520 - s * .16) % 2280 + 2280) % 2280 - 400, y = boden - 236 + 5 * Math.sin(s * .012 + i), segel = (q) => { q.beginPath(); q.moveTo(x, y - 20); q.lineTo(x, y - 210); q.quadraticCurveTo(x + 96, y - 110, x + 104, y - 20); q.closePath(); q.fill(); q.beginPath(); q.moveTo(x - 14, y - 20); q.lineTo(x - 14, y - 170); q.quadraticCurveTo(x - 70, y - 90, x - 76, y - 20); q.closePath(); q.fill(); }, rumpf = (q) => { q.beginPath(); q.moveTo(x - 96, y - 8); q.lineTo(x + 126, y - 8); q.lineTo(x + 88, y + 40); q.lineTo(x - 66, y + 40); q.closePath(); q.fill(); }; aus((q) => { segel(q); rumpf(q); }); auf(['rosa', 'gelb', 'rosa'][i], .95, segel); auf('blau', 1, rumpf); }
    } else auf('blau', .42, (q) => { for (const h of haeuser) { const x = ((h.x - s * .12) % 2392 + 2392) % 2392 - 200; q.fillRect(x, boden - 150 - h.h, h.b, h.h + 160); if (h.t > .6) { q.beginPath(); q.moveTo(x - 6, boden - 150 - h.h); q.lineTo(x + h.b / 2, boden - 210 - h.h); q.lineTo(x + h.b + 6, boden - 150 - h.h); q.fill(); } } });
    aus((q) => { q.beginPath(); q.moveTo(-60, boden - 90); for (let x = -60; x <= W + 60; x += 40) q.lineTo(x, boden - 104 - 34 * Math.sin((x + s * .4) * .004)); q.lineTo(W + 60, H + 60); q.lineTo(-60, H + 60); q.fill(); });
    mehr({ gelb: 1, blau: .2 }, (q) => { q.beginPath(); q.moveTo(-60, H + 60); for (let x = -60; x <= W + 60; x += 40) q.lineTo(x, boden - 104 - 34 * Math.sin((x + s * .4) * .004)); q.lineTo(W + 60, H + 60); q.fill(); });
    for (const b of baeume) { const x = ((b.x - s * .72) % 3870 + 3870) % 3870 - 500, y = boden - 70; if (meer) { const h = 300 * b.s, a = 150 * b.s; auf('blau', .85, (q) => linie(q, [[x, y + 20], [x + 26, y - h]], 13)); schirm(x + 26, y - h, a, b.a > .5); continue; } auf('blau', .85, (q) => linie(q, [[x, y], [x, y - 300 * b.s]], 17)); mehr({ rosa: b.a > .5 ? .95 : .5, ...(b.a > .5 ? { blau: .22 } : { blau: .5, gelb: .9 }) }, (q) => { kreis(q, x, y - 330 * b.s, 125 * b.s, 116 * b.s); kreis(q, x + 70 * b.s, y - 270 * b.s, 80 * b.s); }); }
    aus((q) => q.fillRect(-60, boden - 26, W + 120, 82)); mehr({ rosa: .55, gelb: .9 }, (q) => q.fillRect(-60, boden - 26, W + 120, 82));
    auf('blau', .7, (q) => { for (const [hx, hy, hh] of halme) { const x = ((hx - s) % 2400 + 2400) % 2400 - 200; q.lineWidth = 6; q.beginPath(); q.moveTo(x, hy); q.lineTo(x + 8, hy - hh); q.moveTo(x + 14, hy); q.lineTo(x + 26, hy - hh * .8); q.stroke(); } });
    for (const [i, [hx, hy]] of halme.entries()) if (i % 3 === 0) { const x = ((hx * 1.7 - s) % 2400 + 2400) % 2400 - 200, y = hy + 20; aus((q) => kreis(q, x, y, 19)); auf('rosa', .95, (q) => { for (let k = 0; k < 5; k++) kreis(q, x + Math.cos(k * 1.257) * 12, y + Math.sin(k * 1.257) * 12, 9); }); }
  };
  /** Sonnenschirm mit Streifen. */
  function schirm(x, y, a, rosa) { const haube = (q) => { q.beginPath(); q.moveTo(x - a, y + a * .34); q.quadraticCurveTo(x - a * .8, y - a * .66, x, y - a * .66); q.quadraticCurveTo(x + a * .8, y - a * .66, x + a, y + a * .34); q.closePath(); }; aus((q) => { haube(q); q.fill(); }); auf(rosa ? 'rosa' : 'gelb', .95, (q) => { haube(q); q.fill(); }); auf(rosa ? 'gelb' : 'rosa', .9, (q) => { haube(q); q.clip(); for (const k of [-.62, 0, .62]) { q.beginPath(); q.moveTo(x, y - a * .7); q.lineTo(x + a * (k - .16) * 1.1, y + a * .4); q.lineTo(x + a * (k + .16) * 1.1, y + a * .4); q.fill(); } }); }
  const fahrer = (s, platt, wipp) => {
    const f = radfahrer(s / (TAU * R * 2.4)), m = ([x, y]) => [bx + x * R, boden + y * R + wipp], L = (q, l, lw) => linie(q, l.map(m), lw), dreh = s / R, sinkt = (p) => [p[0], p[1] + platt * .28];
    aus((q) => { L(q, f.beine[1], 46); L(q, f.beine[0], 46); L(q, [f.huefte, f.schulter], 92); kreis(q, ...m(f.kopf), 58, 66); });
    auf('blau', .6, (q) => { L(q, f.beine[1].slice(0, 3), 40); L(q, f.beine[1].slice(2), 26); });
    auf('blau', 1, (q) => { rad(q, ...[bx, boden - R], dreh); rad(q, bx + 3.2 * R, boden - R, dreh, platt); });
    auf('rosa', 1, (q) => { L(q, [f.hinten, f.kurbel, f.lenkkopf, f.rohr, f.kurbel], 19); L(q, [f.hinten, f.rohr], 15); L(q, [f.lenkkopf, sinkt(f.vorn)], 17); });
    auf('blau', 1, (q) => { L(q, [f.rohr, f.sattel], 11); L(q, [[f.sattel[0] - .3, f.sattel[1]], [f.sattel[0] + .28, f.sattel[1] - .03]], 22); L(q, [f.lenkkopf, f.griff, [f.griff[0] + .22, f.griff[1] - .08]], 13); for (const [p] of f.pedale) L(q, [f.kurbel, p], 10); kreis(q, ...m(f.kurbel), 26); });
    const korb = [f.lenkkopf[0] + .22, f.lenkkopf[1] - .5]; auf('gelb', 1, (q) => { const [x, y] = m(korb); q.fillRect(x, y, 104, 74); }); auf('blau', .9, (q) => { const [x, y] = m(korb); q.lineWidth = 6; q.strokeRect(x, y, 104, 74); for (let i = 1; i < 5; i++) linie(q, [[x + i * 21, y], [x + i * 21, y + 74]], 4); linie(q, [[x, y + 37], [x + 104, y + 37]], 4); });
    mehr({ blau: .95 }, (q) => { L(q, f.beine[0].slice(0, 3), 42); }); auf('rosa', .9, (q) => L(q, f.beine[0].slice(2), 28));
    mehr({ rosa: .85, gelb: .95 }, (q) => { L(q, [f.huefte, [(f.huefte[0] + f.schulter[0]) / 2 - .1, (f.huefte[1] + f.schulter[1]) / 2], f.schulter], 88); L(q, f.arm, 34); }); mehr({ rosa: .32, gelb: .3 }, (q) => { kreis(q, ...m(f.kopf), 50, 58); kreis(q, ...m(f.hand), 20); L(q, [f.schulter, f.kopf], 30); });
    auf('blau', 1, (q) => { const [x, y] = m(f.kopf); q.beginPath(); q.moveTo(x - 54, y + 26); q.quadraticCurveTo(x - 78, y - 66, x + 4, y - 72); q.quadraticCurveTo(x + 58, y - 62, x + 48, y - 22); q.quadraticCurveTo(x + 6, y - 40, x - 14, y + 2); q.quadraticCurveTo(x - 28, y + 30, x - 54, y + 26); q.fill(); kreis(q, x + 26, y - 4, 6); linie(q, platt > .5 ? [[x + 18, y + 32], [x + 38, y + 26]] : [[x + 16, y + 22], [x + 28, y + 28], [x + 40, y + 22]], 5); });
    if (platt < .5) auf('rosa', .9, (q) => { const [x, y] = m([f.schulter[0] + .1, f.schulter[1] - .1]); q.lineWidth = 26; q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x - 90, y - 26 + 16 * Math.sin(s * .02), x - 170, y + 22 * Math.sin(s * .025)); q.stroke(); });
  };
  const schrift = (s, x, y, px, p = 1, o = {}) => { if (p <= 0) return; for (const [n, dx, dy, k] of [['rosa', 7, 6, 0], ['blau', 0, 0, 1]]) F.text(s, x + dx, y + dy, px, { ...T, ...o, f: INK[n], a: p, ziel: platte[n], deko: !k, melden: true }); };
  const block = (zl, x, y, px, p, o = {}) => { zl.forEach((s, i) => schrift(s, x, y + i * px * 1.02, px, p, o)); };
  const drucken = (t) => { const n = Math.floor(t * 8); g.globalCompositeOperation = 'multiply'; for (const [i, name] of Object.keys(INK).entries()) { const q = platte[name], w = wuerfel(n * 7 + i), v = VERSATZ[name]; q.save(); q.globalCompositeOperation = 'destination-out'; q.globalAlpha = .8; q.fillStyle = q.createPattern(korn[i], 'repeat'); q.translate(-w.ganz(600), -w.ganz(600)); q.fillRect(0, 0, W + 600, H + 600); q.restore(); g.drawImage(q.canvas, v[0] + w.von(-1, 1), v[1] + w.von(-1, 1)); } g.globalCompositeOperation = 'source-over'; };

  F.klang(0, 'glanz', .3); for (let t = .3; t < z.lage; t += F.schlag * 2) F.klang(t, 'tick', .4); F.klang(.9, 'gloeckchen', .6); if (panne) { F.klang(z.lage + .15, 'knall', .6); F.klang(z.lage + .3, 'luft', 1); } else { F.klang(z.lage + .05, 'steigt', .6); F.klang(z.lage + .7, 'glanz', .6); } F.klang(z.eins, 'whoosh', .7); F.klang(z.eins + .25, 'stempel', .7); cfg.fakten.slice(0, 3).forEach((_, i) => F.klang(z.zwei + .25 + i * .6, 'plopp', .7)); F.klang(z.zwei, 'papier', .6); F.klang(z.ende, 'wisch', .6); F.klang(z.ende + .5, 'pop', .6);

  return (t) => {
    g.drawImage(bogen, 0, 0, W, H); for (const n in platte) platte[n].clearRect(0, 0, W, H);
    const zeigt = E.beide(seg(t, z.eins - .25, z.eins + .3)), foto = E.beide(seg(t, z.zwei - .1, z.zwei + .35)), schluss = E.beide(seg(t, z.ende - .1, z.ende + .5));
    if (zeigt < 1) {
      const s = strecke(t), platt = panne ? E.aus(seg(t, z.lage + .15, z.lage + .9)) : 0, nah = panne ? E.beide(seg(t, z.lage + .5, z.lage + 1.3)) : 0, k = lerp(1, 1.4, nah), wipp = t < steht ? 4 * Math.sin(t * 13) : 0;
      for (const n in platte) { const q = platte[n]; q.save(); q.translate(lerp(0, 491 - (bx + 2.9 * R), nah) , lerp(0, 96, nah)); const cx = bx + 2.9 * R, cy = boden - R; q.translate(cx, cy); q.scale(k, k); q.translate(-cx, -cy); }
      landschaft(s, panne ? 0 : E.wucht(seg(t, z.lage, z.lage + 1))); fahrer(s, platt, wipp);
      if (platt > 0 && t < z.eins) for (let i = 0; i < 7; i++) { const p = ((t - z.lage) * 1.5 + i / 7) % 1; auf('blau', .7 * (1 - p), (q) => linie(q, [[bx + 3.2 * R + 60 + p * 120, boden - 14 - i * 13 * p], [bx + 3.2 * R + 96 + p * 170, boden - 18 - i * 17 * p]], 9)); }
      for (const n in platte) platte[n].restore();
      const h = 1 - seg(t, z.lage - .2, z.lage), a = F.zeilen(cfg.hook, 128, 850, T); if (h > 0) block(a, 56, 390, F.passend(a, 128, 850, T), h);
      const b = F.zeilen(cfg.lage, 128, 850, T); if (t >= z.lage) block(b, 56, 390, F.passend(b, 128, 850, T), seg(t, z.lage + .1, z.lage + .3));
    }
    if (zeigt > 0) { // Zweites Blatt schiebt sich von unten darüber: Produkt als Druck, dann als Foto
      const oy = (1 - zeigt) * (H + 40), my = lerp(840, 640, schluss), k = lerp(1, Math.min(1, 640 / ph), schluss);
      for (const n in platte) { const q = platte[n]; q.save(); q.beginPath(); q.rect(0, oy, W, H); q.clip(); q.clearRect(0, oy, W, H); q.translate(0, oy); }
      mehr({ gelb: .95 }, (q) => q.fillRect(-60, 0, W + 120, H + 60)); aus((q) => { for (let i = 0; i < 26; i++) { const w = i / 26 * TAU + t * .1; q.beginPath(); q.moveTo(491, my); q.arc(491, my, 1700, w, w + TAU / 52); q.fill(); } });
      auf('rosa', .92, (q) => kreis(q, 491, my, lerp(440, 372, schluss) + 8 * Math.sin(t * 3)));
      const q0 = 1 + .02 * Math.sin(t * 2.6); aus((q) => { q.save(); q.translate(491, my); q.scale(k * q0, k * q0); q.translate(-pb / 2, -ph / 2); q.fill(form, 'evenodd'); q.lineWidth = 26; q.lineJoin = 'round'; q.stroke(form); q.restore(); });
      if (foto < 1) for (const n of ['rosa', 'blau']) { const q = platte[n]; q.save(); q.globalAlpha = 1 - foto; q.translate(491, my); q.scale(k * q0, k * q0); q.drawImage(druck[n], -pb / 2, -ph / 2, pb, ph); q.restore(); }
      const name = `${cfg.der} ${cfg.wort}`, raus = 1 - seg(t, z.ende - .2, z.ende); if (raus > 0) schrift(name, 491, 372, F.passend(name, 112, 850, T), raus * seg(t, z.eins + .1, z.eins + .4), { an: 'm' });
      const D = { ...T, f: INK.blau, ziel: platte.blau, melden: true };
      if (schluss > 0) aus((q) => { q.globalAlpha = schluss; q.beginPath(); q.roundRect(50, 1046, 868, 486, 44); q.fill(); });
      if (t >= z.ende) F.tafel(t, { ab: z.ende + .2, an: 'm', x: 484, y: 1128, u: 1500, b: 790, name: { ...D, px: 58 }, preis: { ...D, px: 176 }, knopf: { ...D, px: 50, zeichne: (_, x, y, b, h) => { for (const n in platte) platte[n].save(); aus((q) => { q.beginPath(); q.roundRect(x, y, b, h, 52); q.fill(); }); auf('rosa', .85, (q) => { q.beginPath(); q.roundRect(x, y, b, h, 52); q.fill(); }); for (const n in platte) platte[n].restore(); } }, versand: { ...D, px: 38 } });
      cfg.fakten.slice(0, 3).forEach((s, i) => {
        const ab = z.zwei + .25 + i * .6, p = E.feder(seg(t, ab, ab + .5)); if (p <= 0 || raus <= 0) return;
        const px = F.passend(s, 56, 640, T), b = F.breite(s, px, T) + 76, x = [66, 900 - b, 120][i], y = [1222, 1326, 1430][i], kapsel = (q) => { q.globalAlpha *= raus; q.beginPath(); q.roundRect(x + b / 2 * (1 - p), y, b * p, 86, 43); };
        aus((q) => { kapsel(q); q.fill(); }); auf('blau', 1, (q) => { kapsel(q); q.lineWidth = 7; if (i === 1) q.fill(); else q.stroke(); });
        if (p > .6 && i === 1) aus((q) => { q.globalAlpha = raus; q.font = `600 ${px}px Rund`; q.fillText(s, x + 38, y + 43 + px * .35); }, ['blau']); else if (p > .6) F.text(s, x + 38, y + 43 + px * .35, px, { ...T, f: INK.blau, a: raus, ziel: platte.blau, melden: true });
      });
      for (const n in platte) platte[n].restore();
      drucken(t);
      if (foto > 0) { g.save(); g.translate(0, oy); g.globalAlpha = foto; P.zeig(491, my, pb * k * q0); g.restore(); }
    } else drucken(t);
    F.kennung({ ...T, px: 30, r: 29, voll: [INK.blau, '#FBF5E6'], leer: ['#FBF5E6', INK.blau, INK.blau] });
  };
}
