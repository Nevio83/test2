// Lichtpunkte im Dunkeln: Glühwürmchen irren über die Wiese, finden sich und werden zum Produkt. Dann geht das Licht an.

import { W, H, E, seg, clamp, lerp, TAU, gemalt, wuerfel } from '../film.js';
import { funke, glut } from '../bild.js';
import { produkt } from '../produkt.js';

const WARM = '#FFC861', GRUEN = '#C9F58A';

export async function baue(F) {
  await F.schriften({ Zart: 'poiret-one-400', Text: ['josefin-sans-600', '600'] });
  const { cfg, g, z } = F, P = await produkt(F), r = wuerfel(F.saat * 13 + cfg.id), leuchte = glut(F, { teiler: 8, weich: 7 });
  const b = P.passt(620, 780), h = b * P.v, cx = 491, cy = 930, an = z.eins + 1.4;
  const nacht = gemalt(W, H, (q) => {
    const v = q.createLinearGradient(0, 0, 0, H); v.addColorStop(0, '#050B14'); v.addColorStop(.55, '#0A1A1C'); v.addColorStop(.8, '#0C2416'); v.addColorStop(1, '#040A06'); q.fillStyle = v; q.fillRect(0, 0, W, H);
    for (let i = 0; i < 130; i++) { q.fillStyle = `rgba(230,240,255,${r.von(.15, .7)})`; q.beginPath(); q.arc(r() * W, r() * 760, r.von(.8, 2.4), 0, TAU); q.fill(); }
    for (const [y, f, n, hoch] of [[1240, '#081510', 30, 330], [1330, '#050E09', 22, 250]]) { q.fillStyle = f; for (let i = 0; i < n; i++) { const x = (i + r()) * W / n, a = r.von(.5, 1) * hoch; q.beginPath(); q.moveTo(x - a * .2, y + 40); for (let k = 0; k < 4; k++) { const yy = y - a * k / 4, w = a * .2 * (1 - k / 4.6); q.lineTo(x - w, yy); q.lineTo(x - w * .55, yy - a * .06); } q.lineTo(x, y - a); for (let k = 3; k >= 0; k--) { const yy = y - a * k / 4, w = a * .2 * (1 - k / 4.6); q.lineTo(x + w * .55, yy - a * .06); q.lineTo(x + w, yy); } q.lineTo(x + a * .2, y + 40); q.fill(); } q.fillRect(0, y, W, H); }
  });
  const halme = Array.from({ length: 170 }, () => ({ x: r() * W, h: r.von(90, 330), w: r.von(5, 13), n: r.von(-.35, .35), p: r() * 6, f: r.aus(['#0B2413', '#07180C', '#123019']) }));
  const N = 2300, dicht = clamp(P.a.reduce((s, a) => s + a, 0) / P.a.length * b * h / 330000, .14, 1), ziel = P.punkte(N, { saat: 3, kante: .62 }), warm = [funke('#FFD27A'), funke('#FFF0C4'), funke(GRUEN), funke('#FFA94A')];
  const punkte = ziel.map((q) => { const w = r() * TAU, rad = r.von(120, 760); return { x: cx - b / 2 + q.x * b, y: cy - h / 2 + q.y * b, f: q.f, l: q.l, hx: 500 + Math.cos(w) * rad, hy: 1080 + Math.sin(w) * rad * .75, ab: r() * .75, frueh: r() < .1, art: r() < .7 ? 0 : r.ganz(4), g: r.von(9, 19) * (.6 + q.l * .7), p: r() * TAU, s: r.von(.5, 1.6) }; });
  // Helle Produkte überstrahlen sonst: Nach dem Leuchten kommt das Foto noch einmal darüber, je heller, desto deckender
  let hell = 0, n = 0; P.a.forEach((a, i) => { if (a > .6) { hell += P.l[i]; n++; } }); const nach = clamp((hell / n - .45) / .3) * .85;
  F.klang(0, 'gloeckchen', .5); F.klang(z.eins - 2, 'wind', .5); F.klang(z.eins - .4, 'schimmer', .8); F.klang(an, 'schalter', 1); F.klang(an + .05, 'kling', .6); cfg.fakten.slice(0, 3).forEach((_, i) => F.klang(z.zwei + .15 + i * .55, 'gloeckchen', .35)); F.klang(z.ende + .2, 'gloeckchen', .5);

  return (t) => {
    g.drawImage(nacht, 0, 0);
    const licht = t < an ? 0 : clamp(seg(t, an, an + .1) * (t < an + .2 ? .6 : 1) + (t > an + .16 && t < an + .24 ? -.35 : 0)), schluss = E.beide(seg(t, z.ende - .1, z.ende + .7)), k = lerp(1, Math.min(1, 640 / h), schluss), my = lerp(cy, 660, schluss) + 5 * Math.sin(t * 1.2), foto = licht * E.sanft(seg(t, an, an + .7));
    if (licht > 0) { const v = g.createRadialGradient(cx, my, 40, cx, my, 980); v.addColorStop(0, `rgba(255,190,92,${.5 * licht})`); v.addColorStop(.4, `rgba(210,130,50,${.24 * licht})`); v.addColorStop(1, 'rgba(120,70,20,0)'); g.fillStyle = v; g.fillRect(0, 0, W, H); }
    for (const q of halme) { const n = q.n + .12 * Math.sin(t * 1.3 + q.p); g.fillStyle = q.f; g.beginPath(); g.moveTo(q.x - q.w, H - 210); g.quadraticCurveTo(q.x + n * q.h * .3, H - 210 - q.h * .6, q.x + n * q.h, H - 210 - q.h); g.quadraticCurveTo(q.x + n * q.h * .4 + q.w, H - 210 - q.h * .5, q.x + q.w, H - 210); g.fill(); } g.fillStyle = '#06120A'; g.fillRect(0, H - 214, W, 214);
    if (foto > 0) { g.save(); g.globalAlpha = foto; g.shadowColor = 'rgba(255,190,100,.5)'; g.shadowBlur = 50; P.zeig(cx, my, b * k); g.restore(); }
    // Würmchen: erst wenige, dann ein Schwarm, der sich auf das Produkt setzt
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const q of punkte) {
      const da = q.frueh ? 1 : seg(t, z.eins - 2.6 + q.ab * 1.2, z.eins - 1.9 + q.ab * 1.2); if (da <= 0) continue;
      const p = E.beide(seg(t, z.eins - 2 + q.ab, z.eins - .4 + q.ab)), wx = q.hx + 90 * Math.sin(t * q.s * .7 + q.p) + 40 * Math.sin(t * q.s * 1.9 + q.p * 3), wy = q.hy + 70 * Math.cos(t * q.s * .8 + q.p * 2) + 26 * Math.sin(t * 2.3 * q.s + q.p), dreh = (1 - p) * p * 2.6;
      const zx = cx + (q.x - cx) * k, zy = my + (q.y - cy) * k, lx = lerp(wx, zx, p), ly = lerp(wy, zy, p), dx = lx - cx, dy = ly - my, x = cx + dx * Math.cos(dreh) - dy * Math.sin(dreh), y = my + dx * Math.sin(dreh) + dy * Math.cos(dreh);
      const blinken = p < 1 ? .45 + .55 * Math.max(0, Math.sin(t * 2.4 * q.s + q.p)) : .55 + .3 * Math.sin(t * 3 * q.s + q.p), s = q.g * lerp(1.7, 1, p);
      const a = da * blinken * lerp(lerp(1, dicht, p), .06, foto); if (a < .02) continue;
      g.globalAlpha = Math.min(1, a); g.drawImage(warm[q.frueh ? 2 : q.art], x - s, y - s, s * 2, s * 2);
    }
    g.restore();
    leuchte(lerp(.6, .16, foto)); if (foto > .5 && nach) P.zeig(cx, my, b * k, { a: nach * (foto * 2 - 1) });
    F.kennung({ s: 'Text', g: 600, px: 30, hoch: .29, r: 30, voll: [WARM, '#1A1206'], leer: ['rgba(8,16,12,.6)', '#FFE7B8', '#FFE7B8'], linie: 3 });
    const Z = { s: 'Zart', g: 400, f: '#FFF3D6', k: ['rgba(255,243,214,.9)', 2.4] }, weg = 1 - seg(t, z.eins - .6, z.eins - .2), raus = 1 - seg(t, z.ende - .2, z.ende);
    if (weg > 0) F.absatz(cfg.hook, 60, 400, F.passend(F.zeilen(cfg.hook, 128, 860, Z), 128, 860, Z), 860, { ...Z, a: weg, zeile: 1.06 });
    if (t > z.eins && raus > 0) { const n = `${cfg.der} ${cfg.wort}.`; F.absatz(n, 60, 392, F.passend(n, 118, 860, Z), 900, { ...Z, p: seg(t, z.eins + .1, z.eins + .8), a: raus }); }
    cfg.fakten.slice(0, 3).forEach((s, i) => { const ab = z.zwei + .15 + i * .55, p = E.aus(seg(t, ab, ab + .6)); if (p <= 0 || raus <= 0) return; const y = 1396 + i * 62; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = raus * p; g.drawImage(warm[0], 60, y - 34, 40, 40); g.restore(); F.text(s, 118, y, F.passend(s, 50, 790, { s: 'Text', g: 600 }), { s: 'Text', g: 600, f: '#FFF3D6', a: p * raus }); });
    if (t >= z.ende) F.tafel(t, { ab: z.ende + .2, an: 'm', x: 483, y: 1120, b: 840, name: { s: 'Text', g: 600, px: 54, f: '#FFF3D6' }, preis: { ...Z, px: 190 }, knopf: { s: 'Text', g: 600, px: 50, bg: WARM, f: '#1A1206', r: 52 }, versand: { s: 'Text', g: 600, px: 38, f: '#FFE7B8' } });
  };
}
