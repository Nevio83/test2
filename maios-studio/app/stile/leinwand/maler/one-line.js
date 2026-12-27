// Eine Linie: Ein Stift zeichnet das Produkt, ohne abzusetzen. Erst nah am Stift, dann mit Abstand, zuletzt füllt sich die Zeichnung mit dem Foto.

import { W, H, E, seg, clamp, lerp, wuerfel, gemalt } from '../film.js';
import { papier } from '../bild.js';
import { Zug, runde } from '../form.js';
import { produkt } from '../produkt.js';

const TINTE = '#1B1A18', ROT = '#B83A0B', GRUND = '#F5F1E7';

/** Alle Züge zu einem einzigen verbinden: immer beim nächstgelegenen Anfang weiter. */
function ohneAbsetzen(liste, start) {
  const rest = liste.map((z) => ({ p: z.p, zu: z.zu })), weg = [start];
  while (rest.length) {
    const [x, y] = weg.at(-1);
    let gut = null;
    rest.forEach((z, n) => {
      const pruef = z.zu ? z.p.map((_, i) => i).filter((i) => i % 4 === 0) : [0, z.p.length - 1];
      for (const i of pruef) { const d = Math.hypot(z.p[i][0] - x, z.p[i][1] - y); if (!gut || d < gut.d) gut = { d, n, i }; }
    });
    const { p, zu } = rest.splice(gut.n, 1)[0], folge = zu ? [...p.slice(gut.i), ...p.slice(1, gut.i + 1)] : gut.i ? [...p].reverse() : p;
    const a = weg.at(-1), v = weg.at(-3) || a, b = folge[0], n = folge[Math.min(3, folge.length - 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) * .35;
    const norm = (q, r) => { const l = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1; return [(q[0] - r[0]) / l * d, (q[1] - r[1]) / l * d]; }, h = norm(a, v), k = norm(b, n);
    for (let i = 1; i < 10; i++) { const t = i / 10, u = 1 - t; weg.push([0, 1].map((c) => u ** 3 * a[c] + 3 * u * u * t * (a[c] + h[c]) + 3 * u * t * t * (b[c] + k[c]) + t ** 3 * b[c])); }
    weg.push(...folge);
  }
  return weg;
}

export async function baue(F) {
  await F.schriften({ Hand: 'gochi-hand-400', Pinsel: 'caveat-brush-400' });
  const { cfg, g, z } = F, P = await produkt(F), grund = papier(GRUND, { saat: F.saat + 2, staerke: .3 }), r = wuerfel(F.saat);
  const b = P.passt(700, 860), h = b * P.v, x0 = 491 - b / 2, y0 = 1010 - h / 2;
  const { aussen, innen } = P.zeichnung(b, { viel: .42, min: 46, hoechstens: 20, sigma: 2.4 });
  const roh = [...aussen.slice(0, 1), ...aussen.slice(1).filter((q) => q.lang > 90), ...innen].map((q) => ({ p: q.p.map(([x, y]) => [x + x0, y + y0]), zu: q.zu }));
  const boden = y0 + h + 34, links = roh[0].p.reduce((m, q) => (q[1] > m[1] - 20 && q[0] < m[0] ? q : m), roh[0].p.reduce((m, q) => (q[1] > m[1] ? q : m)));
  const punkte = ohneAbsetzen(roh, [links[0] - 40, boden]), letzter = punkte.at(-1);
  const linie = new Zug(runde([[-80, boden + 8], [links[0] * .4, boden - 6], ...punkte, [lerp(letzter[0], x0 + b, .6), lerp(letzter[1], boden, .7)], [x0 + b + 60, boden - 4], [W + 80, boden + 10]], 1));
  const fertig = z.eins + .35, male = (t) => linie.lang * (.06 + .94 * E.beide(seg(t, -.4, fertig)) ** .92);
  // Heller Schein hinter Frage und Antworten, damit die Linie dort nicht stört
  const schein = gemalt(W, H, (q) => [[0, 700, 0], [1100, H, 1]].forEach(([a, e, unten]) => { const v = q.createLinearGradient(0, unten ? a : e, 0, unten ? a + 120 : e - 160); v.addColorStop(0, 'rgba(245,241,231,0)'); v.addColorStop(1, 'rgba(245,241,231,.94)'); q.fillStyle = v; q.fillRect(0, a, W, e - a); }));

  const name = `${cfg.der} ${cfg.wort}.`, px0 = F.passend(name, 118, 850, { s: 'Pinsel' }), klein = Math.min(.9, 585 / h);

  F.klang(.05, 'kratz', .5);
  for (let t = .5; t < fertig - .4; t += .62 + r() * .3) F.klang(t, 'kratz', .2 + r() * .15);
  F.klang(fertig - .05, 'schimmer', .7); F.klang(fertig, 'plopp', .5);
  cfg.fakten.slice(0, 3).forEach((_, i) => F.klang(z.zwei + .2 + i * .55, 'stift', .6));
  F.klang(z.ende + .25, 'stempel', .6);

  return (t) => {
    const s = male(t), [px, py] = linie.bei(s), nah = 1 - E.sanft(seg(t, z.eins - 2.6, z.eins - .3)), mass = lerp(1, 2.3, nah), schluss = E.beide(seg(t, z.ende - .1, z.ende + .6)), zwei = E.beide(seg(t, z.zwei - .1, z.zwei + .6));
    g.drawImage(grund, 0, 0);
    // Kamera: nah am Stift, später das ganze Blatt; am Ende rückt das Produkt nach oben
    const mx = lerp(491, lerp(491, px, .92), nah), my = lerp(1010, py, nah), zx = 491, zurueck = Math.max(zwei, schluss), zy = lerp(lerp(1010, 1000, nah), 1062 - h * klein / 2, zurueck), k = mass * lerp(1 + .05 * seg(t, fertig, z.zwei), klein, zurueck) * (1 + .008 * Math.sin(t * .9));
    g.save(); g.translate(zx, zy); g.scale(k, k); g.translate(-mx, -my);
    const farbe = E.sanft(seg(t, fertig, fertig + .7));
    if (farbe > 0) {
      g.save();
      g.beginPath(); g.arc(letzter[0], letzter[1], 40 + farbe * Math.hypot(b, h) * 1.1, 0, 7); g.clip();
      P.zeig(491, 1010, b); g.restore();
    }
    g.lineCap = g.lineJoin = 'round';
    const dick = 8.5 / Math.sqrt(mass), rotAb = Math.max(0, s - 330 / Math.sqrt(mass));
    g.globalAlpha = 1 - farbe; g.strokeStyle = TINTE; g.lineWidth = dick;
    g.beginPath(); linie.pfad(g, 0, s); g.stroke();
    if (s < linie.lang - 1) { g.strokeStyle = ROT; g.beginPath(); linie.pfad(g, rotAb, s); g.stroke(); g.fillStyle = ROT; g.beginPath(); g.arc(px, py, dick * .9, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    // Boden bleibt stehen
    if (farbe > 0) { g.strokeStyle = TINTE; g.lineWidth = dick; g.beginPath(); g.moveTo(-600, boden + 8); g.quadraticCurveTo(x0, boden - 8, x0 + b * .06, boden + 2); g.moveTo(x0 + b * .94, boden + 2); g.quadraticCurveTo(x0 + b + 200, boden - 10, W + 600, boden + 10); g.stroke(); }
    g.restore();

    if (t < z.eins) {
      const weg = 1 - E.ein(seg(t, z.eins - .35, z.eins));
      g.globalAlpha = weg; g.drawImage(schein, 0, 0); g.globalAlpha = 1;
      F.absatz(cfg.frage, 60, 372, 104, 860, { s: 'Pinsel', f: TINTE, p: 1, a: weg, zeile: 1 });
      cfg.antworten.forEach((a, i) => { const ab = z.raten + i * F.schlag, p = E.feder(seg(t, ab, ab + .6)); if (p > 0) F.text(`${'ABC'[i]}  ${a}?`, 74 + (1 - p) * -60, 1290 + i * 88, 70, { s: 'Hand', f: TINTE, a: clamp(p * 2) * weg }); });
    }
    F.kennung({ s: 'Hand', g: 400, px: 34, h: 58, wort: t < fertig ? 'Rätsel' : cfg.wort, voll: [TINTE, GRUND], leer: [null, TINTE, TINTE], r: 26 });
    if (t >= fertig && t < z.ende + .2) {
      const raus = 1 - seg(t, z.ende - .1, z.ende + .2), p = E.wucht(seg(t, fertig, fertig + .5));
      F.text(name, 60, 380 + (1 - p) * 40, px0, { s: 'Pinsel', f: TINTE, a: p * raus });
      // Die Linie zieht weiter: ein Schwung unter dem Namen
      const lang = F.breite(name, px0, { s: 'Pinsel' });
      g.save(); g.globalAlpha = raus; g.strokeStyle = ROT; g.lineWidth = 10; g.beginPath(); new Zug(runde([[58, 418], [58 + lang * .5, 404], [58 + lang, 412], [58 + lang * .55, 424], [58 + lang * .3, 436], [58 + lang * .7, 434]], 2)).pfad(g, 0, lang * 1.9 * E.beide(seg(t, fertig + .3, fertig + 1.1))); g.stroke(); g.restore();
      F.absatz(cfg.akte[3], 62, 512, 58, 840, { s: 'Hand', f: '#4A463F', p: seg(t, fertig + .8, fertig + 1.5), a: raus * (1 - seg(t, z.zwei, z.zwei + .3)) });
      cfg.fakten.slice(0, 3).forEach((f, i) => {
        const ab = z.zwei + .2 + i * .55, q = seg(t, ab, ab + .45), y = 1206 + i * 112;
        if (q <= 0) return;
        g.save(); g.globalAlpha = raus; g.strokeStyle = ROT; g.lineWidth = 9; g.lineCap = g.lineJoin = 'round'; g.beginPath(); new Zug([[66, y - 26], [88, y - 4], [130, y - 58]]).pfad(g, 0, 140 * E.aus(q)); g.stroke(); g.restore();
        F.absatz(f, 160, y, 66, 760, { s: 'Hand', f: TINTE, p: q, art: 'tippen', a: raus });
      });
    }
    if (t >= z.ende) {
      F.tafel(t, { ab: z.ende + .1, x: 60, y: 1140, b: 860, name: { s: 'Hand', g: 400, px: 62, f: TINTE }, preis: { s: 'Pinsel', g: 400, px: 190, f: TINTE }, knopf: { s: 'Hand', g: 400, px: 56, h: 100, bg: ROT, r: 50, f: '#fff' }, versand: { s: 'Hand', g: 400, px: 42, f: '#4A463F' } });
    }
  };
}
