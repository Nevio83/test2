// Vorspann wie im alten Agentenfilm: ausgeschnittene Formen in Schwarz, Creme und Rot, Verfolgung über Dächer, Suchscheinwerfer, geheimer Auftrag.

import { W, H, E, seg, clamp, lerp, TAU, wuerfel } from '../film.js';
import { papier } from '../bild.js';
import { schattenriss, HALTUNG } from '../figur.js';
import { produkt } from '../produkt.js';

const SCHWARZ = '#17130F', CREME = '#F4E9D0', ROT = '#D63A1E', GELB = '#EDB031';

export async function baue(F) {
  await F.schriften({ Schnitt: 'londrina-solid-900' });
  const { cfg, g, z } = F, P = await produkt(F), r = wuerfel(F.saat + 9), T = { s: 'Schnitt', g: 900 }, B = F.schlag;
  const faser = papier('#FFFFFF', { staerke: .5 }), pb = P.passt(560, 600), ph = pb * P.v;
  const haeuser = Array.from({ length: 12 }, (_, i) => ({ b: r.von(190, 330), h: r.von(0, 150), f: r.aus([ROT, ROT, '#B92F17', GELB]), i })); let ges = 0; for (const h of haeuser) { h.x = ges; ges += h.b + 10; }
  // Ausgeschnitten: leicht schiefe Vielecke statt glatter Kästen
  const schnipsel = (x, y, b, h, f, saat = 1, w = 9) => { const q = wuerfel(saat); g.fillStyle = f; g.beginPath(); g.moveTo(x + q.von(-w, w), y + q.von(-w, w)); g.lineTo(x + b + q.von(-w, w), y + q.von(-w, w)); g.lineTo(x + b + q.von(-w, w), y + h + q.von(-w, w)); g.lineTo(x + q.von(-w, w), y + h + q.von(-w, w)); g.fill(); };
  const mantel = (q, k, u, lang = .34, wehen = 1) => { const s = k.j, m = ([x, y]) => [x * k.gr, y * k.gr], [sx, sy] = m(s.schulter), [hx, hy] = m(s.huefte), w = k.gr * .1 * wehen; q.beginPath(); q.moveTo(sx + k.gr * .06, sy); q.lineTo(hx + k.gr * .075, hy); q.lineTo(hx + k.gr * .05 - w * .2, hy + k.gr * lang * .62); q.quadraticCurveTo(hx - k.gr * .06, hy + k.gr * lang * .7, hx - k.gr * .12 - w * (1.6 + Math.sin(u * TAU * 2) * .5), hy + k.gr * lang * (.72 - .22 * wehen)); q.quadraticCurveTo(hx - k.gr * .12, hy - k.gr * .02, sx - k.gr * .075, sy); q.fill(); };
  const hut = (q, k) => { const [x, y] = k.kopfbei, s = k.gr; q.save(); q.translate(x, y); q.rotate(-k.j.w); q.beginPath(); q.ellipse(0, -.04 * s, .115 * s, .016 * s, -.05, 0, TAU); q.fill(); q.beginPath(); q.moveTo(-.058 * s, -.04 * s); q.lineTo(-.05 * s, -.112 * s); q.quadraticCurveTo(0, -.092 * s, .046 * s, -.114 * s); q.lineTo(.058 * s, -.04 * s); q.fill(); q.fillStyle = ROT; q.fillRect(-.056 * s, -.058 * s, .112 * s, .015 * s); q.restore(); };
  const agent = (x, y, s, h, u, o = {}) => schattenriss(g, x, y, s, h, { farbe: SCHWARZ, dick: .92, ...o, vor: (q, k) => { k.gr = s; if (o.mantel) mantel(q, k, u, .36, o.wehen ?? 1); }, nach: (q, k) => { k.gr = s; hut(q, k); if (o.koffer) { const [a, b] = k.haende[0]; q.fillStyle = o.koffer; q.fillRect(a - .09 * s, b, .18 * s, .115 * s); q.fillRect(a - .03 * s, b - .02 * s, .06 * s, .03 * s); } } });
  const daecher = (s, y, t) => { for (let k = -1; k < 3; k++) for (const h of haeuser) { const x = h.x + k * ges - s % ges; if (x > W + 20 || x + h.b < -20) continue; schnipsel(x, y + 40 + h.h * .25, h.b, 1000, h.f, h.i + 1, 7); const w = wuerfel(h.i + 40), f = h.f === GELB ? SCHWARZ : GELB; for (let j = 0; j < 5; j++) for (let n = 0; n < 3; n++) if (w() < .58) { const an = Math.sin(t * .7 + h.i * 3 + j * 5 + n) > -.86; g.fillStyle = an ? f : SCHWARZ; g.fillRect(x + 28 + n * (h.b - 40) / 3, y + 106 + h.h * .25 + j * 96, 38, 52); } } schnipsel(-20, y, W + 40, 17, SCHWARZ, 3, 3); g.fillStyle = CREME; g.fillRect(-20, y - 7, W + 40, 9); };
  const balken = (p, farben, dreh) => { g.save(); g.translate(W / 2, H / 2); g.rotate(dreh); farben.forEach((f, i) => { const q = E.wucht(clamp(p * 1.7 - i * .13)); if (q > 0) { g.fillStyle = f; g.fillRect(-1500, -1400 + i * 2800 / farben.length, 3000 * q, 2800 / farben.length + 3); } }); g.restore(); };
  const haken = F.satz(cfg.hook, 170, 850, 330, T), auftrag = F.satz(cfg.akte[1], 170, 820, 420, T), fakten = cfg.fakten.slice(0, 3), je = (z.ende - z.zwei) / 3, rand = 1050 - (F.zeilen(cfg.ende.name, 74, 850, T).length - 1) * 78;
  F.klang(0, 'tief', .5); for (let t = 0; t < z.lage; t += B / 2) F.klang(t, 'tick', .3); F.klang(z.lage - .3, 'whoosh', .7); F.klang(z.lage + .1, 'stempel', .8); F.klang(z.lage + .7, 'stempel', .6); F.klang(z.eins, 'schalter', 1); F.klang(z.eins + .9, 'schalter', .8); F.klang(z.eins + 1, 'glanz', .7); fakten.forEach((_, i) => { F.klang(z.zwei + i * je, 'wisch', .7); }); F.klang(z.ende, 'whoosh', .6); F.klang(z.ende + .4, 'stempel', .7);

  return (t) => {
    if (t < z.lage) { // Verfolgung vor dem Mond
      g.fillStyle = SCHWARZ; g.fillRect(0, 0, W, H); const q = wuerfel(2); for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(244,233,208,${q.von(.2, .8)})`; g.fillRect(q() * W, q() * 1100, 5, 5); }
      g.fillStyle = CREME; g.beginPath(); for (let i = 0; i < 40; i++) { const w = i / 40 * TAU, rr = 352 + 5 * Math.sin(i * 4.7); g.lineTo(520 - t * 8 + Math.cos(w) * rr, 1030 + Math.sin(w) * rr); } g.fill();
      const s = t * 560, u = t * 2.15, sprung = (v) => { const p = (v % 2.4) / 2.4; return p > .62 ? Math.sin((p - .62) / .38 * Math.PI) * 74 : 0; };
      agent(700, 1262 - sprung(t), 470, HALTUNG.rennen(u), u, { mantel: true, koffer: GELB }); agent(276, 1262 - sprung(t - .34 + 2.4), 420, HALTUNG.rennen(u + .4), u + .4);
      daecher(s, 1262, t); haken.zl.forEach((k, i) => F.text(k, 56, 300 + haken.px * .84 + i * haken.px * 1.02, haken.px, { ...T, f: CREME, dreh: (i % 2 ? -1 : 1) * .012 }));
    } else if (t < z.eins) { // Der Auftrag
      g.fillStyle = CREME; g.fillRect(0, 0, W, H); balken((t - z.lage + .1) * 1.5, [ROT, ROT, SCHWARZ, ROT, SCHWARZ, ROT, ROT], -.2);
      const p = E.wucht(seg(t, z.lage + .06, z.lage + .36)); g.save(); g.translate((1 - p) * -900, 0); schnipsel(40, 640, 640, 150, CREME, 4); F.text('Der Auftrag:', 78, 758, 124, { ...T, f: SCHWARZ, dreh: -.012 }); g.restore();
      const q = E.wucht(seg(t, z.lage + .62, z.lage + .95)), h = auftrag.zl.length * auftrag.px * 1.03 + 76; g.save(); g.translate((1 - q) * 1100, 0); schnipsel(40, 830, 876, h, SCHWARZ, 7); auftrag.zl.forEach((k, i) => F.text(k, 82, 862 + auftrag.px * .84 + i * auftrag.px * 1.03, auftrag.px, { ...T, f: CREME })); g.restore();
    } else if (t < z.zwei) { // Suchscheinwerfer
      const u = t - z.eins, gef = E.beide(seg(u, .35, 1.05)), x = lerp(180 + 130 * Math.sin(u * 5), 491, gef), y = lerp(1150, 970, gef), rr = lerp(170, 372, E.wucht(seg(u, .9, 1.25))); g.fillStyle = SCHWARZ; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(244,233,208,.17)'; for (const qx of [-60, 1040]) { const w = Math.atan2(y - 1800, x - qx), n = w + Math.PI / 2; g.beginPath(); g.moveTo(qx, 1800); g.lineTo(x + Math.cos(n) * rr, y + Math.sin(n) * rr); g.arc(x, y, rr, n, n + Math.PI, qx > 500); g.fill(); }
      g.save(); g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fillStyle = CREME; g.fill(); g.clip(); g.fillStyle = 'rgba(23,19,15,.16)'; g.save(); g.translate(491 - pb / 2 + 26, 970 - ph / 2 + 26); g.fill(P.umrissPfad(pb), 'evenodd'); g.restore(); P.zeig(491, 970, pb * (1 + .02 * u)); g.restore();
      agent(120, 1560, 330, HALTUNG.stehen(t), 0, { mantel: true, wehen: .1, farbe: '#000' }); const p = E.wucht(seg(u, 1.05, 1.35)); if (p > 0) { const zl = [cfg.der.toUpperCase(), cfg.wort.toUpperCase()], px = F.passend(zl[1], 150, 780, T), b = F.breite(zl[1], px, T); g.save(); g.translate((1 - p) * -1000, 0); schnipsel(40, 304, b + 84, px * 1.96 + 42, ROT, 9); zl.forEach((k, i) => F.text(k, 80, 324 + px * .84 + i * px * .98, px, { ...T, f: CREME })); g.restore(); }
    } else if (t < z.ende) { // Besetzung: die Fakten
      const nr = Math.min(2, Math.floor((t - z.zwei) / je)), ab = z.zwei + nr * je, u = t - ab, f = [[ROT, CREME, SCHWARZ], [CREME, SCHWARZ, ROT], [GELB, SCHWARZ, ROT]][nr], vor = [[SCHWARZ], [ROT], [CREME]][nr][0]; g.fillStyle = vor; g.fillRect(0, 0, W, H); balken(u * 3.4 + .1, Array(6).fill(f[0]), [-.2, .16, -.12][nr]);
      const x = [640, 330, 610][nr] + u * 14, y = 1090, k = E.wucht(seg(u, .08, .4)); g.fillStyle = f[2]; g.beginPath(); g.arc(x, y, 330 * k, 0, TAU); g.fill(); g.save(); g.translate(x, y); g.scale(k, k); g.rotate([-.12, .1, -.06][nr]); P.zeig(0, 0, Math.min(pb, 520 / P.v, 540)); g.restore();
      const s = F.satz(fakten[nr], 168, 830, 340, T), p = E.wucht(seg(u, .12, .42)); g.save(); g.translate((1 - p) * (nr % 2 ? 1000 : -1000), 0); F.text(['mit', 'und', 'sowie'][nr], 62, 372, 96, { ...T, f: nr ? ROT : GELB }); s.zl.forEach((q, i) => F.text(q, 58, 396 + s.px * .84 + i * s.px * 1.02, s.px, { ...T, f: f[1] })); g.restore();
    } else { // Schluss
      g.fillStyle = SCHWARZ; g.fillRect(0, 0, W, H); balken((t - z.ende) * 3 + .15, [ROT, ROT, ROT, ROT, ROT], -.2); const p = E.wucht(seg(t, z.ende + .05, z.ende + .5)), k = Math.min(1, 520 / ph, 640 / pb); g.fillStyle = CREME; g.beginPath(); for (let i = 0; i < 40; i++) { const w = i / 40 * TAU, rr = (330 + 5 * Math.sin(i * 4.7)) * p; g.lineTo(491 + Math.cos(w) * rr, rand - 366 + Math.sin(w) * rr); } g.fill(); P.zeig(491, rand - 366 + 5 * Math.sin(t * 2), pb * k * p);
      const q = E.wucht(seg(t, z.ende + .1, z.ende + .5)); g.save(); g.translate(0, (1 - q) * 900); schnipsel(-30, rand, W + 60, 1000, SCHWARZ, 5, 14); agent(850, rand + 8, 235, HALTUNG.stehen(t), 0, { mantel: true, wehen: .1, koffer: GELB, spiegel: true }); g.restore();
      F.tafel(t, { ab: z.ende + .25, x: 56, y: 1160, u: 1506, b: 850, name: { ...T, px: 74, f: CREME }, preis: { ...T, px: 206, f: GELB }, preisAb: .92, knopf: { ...T, px: 62, bg: ROT, f: CREME, r: 0, h: 104 }, versand: { ...T, px: 46, f: CREME } });
    }
    g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = .8; g.drawImage(faser, 0, 0, W, H); g.restore();
    F.kennung({ ...T, px: 36, hoch: .32, r: 0, voll: [CREME, SCHWARZ], leer: [SCHWARZ, CREME, CREME], linie: 4 });
  };
}
