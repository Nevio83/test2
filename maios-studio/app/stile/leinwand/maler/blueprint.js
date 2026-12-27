// Bauplan: Hilfslinien, Umriss, Einzelteile mit Hinweislinien, Kennwerte im Schriftfeld. Zuletzt fährt ein Lichtstreifen drüber, und aus der Zeichnung wird das Foto.

import { W, H, E, seg, clamp, lerp, TAU, gemalt, wuerfel } from '../film.js';
import { koernung, rand } from '../bild.js';
import { zeichne } from '../form.js';
import { produkt } from '../produkt.js';

const WEISS = '#F2F7FF', MATT = 'rgba(214,230,255,.55)', BLAU = '#1C4C9B';

export async function baue(F) {
  await F.schriften({ Hand: 'architects-daughter-400', Zahl: 'share-tech-mono-400', Chivo: ['/schriften/chivo-latin.woff2', '400 800'] });
  const { cfg, g, z } = F, P = await produkt(F), r = wuerfel(F.saat);
  const b = P.passt(600, 740), h = b * P.v, cx = 500, cy = 930, x0 = cx - b / 2, y0 = cy - h / 2;
  const blatt = gemalt(W, H, (q) => {
    const v = q.createRadialGradient(500, 850, 100, 540, 960, 1200); v.addColorStop(0, '#2A62B8'); v.addColorStop(.6, BLAU); v.addColorStop(1, '#123468'); q.fillStyle = v; q.fillRect(0, 0, W, H);
    for (const [s, a] of [[36, .07], [180, .13]]) { q.strokeStyle = `rgba(230,240,255,${a})`; q.lineWidth = 2; q.beginPath(); for (let x = 32; x < W; x += s) { q.moveTo(x, 0); q.lineTo(x, H); } for (let y = 24; y < H; y += s) { q.moveTo(0, y); q.lineTo(W, y); } q.stroke(); }
    for (const [x, y, d] of [[0, 1180, 1], [0, 610, 0]]) { const f = q.createLinearGradient(0, y - 40, 0, y + 40); f.addColorStop(0, 'rgba(255,255,255,0)'); f.addColorStop(.5, d ? 'rgba(255,255,255,.09)' : 'rgba(0,10,40,.14)'); f.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = f; q.fillRect(x, y - 40, W, 80); }
    koernung(q, W, H, .07, 4); rand(q, .34, W, H, '4,16,44');
  });
  const { aussen, innen } = P.zeichnung(b, { viel: .62, min: 18, hoechstens: 90 });
  const breitestes = Math.max(...cfg.teile.slice(0, 4).map(([, , name]) => F.breite(name, 42, { s: 'Hand' }))), tp = Math.round(clamp(42 * Math.max(x0 - 74, 906 - x0 - b) / breitestes, 33, 42));
  const teile = P.hinweise(cfg.teile.slice(0, 4).map(([px, py, name], i) => ({ x: x0 + b * px / 100, y: y0 + h * py / 100, name, i })), { x0, y0, b }, { l: 62, r: 918, o: 300 + 96 * F.zeilen(cfg.hook, 84, 850).length, u: 1330 }, (n) => [F.breite(n, tp, { s: 'Hand' }), 52]);
  const gross = Math.min(1.12, 640 / h, 780 / b);

  const licht = z.ende - .9, zahlen = cfg.zahlen.slice(0, 3);
  F.klang(.1, 'papier', .7); for (let t = .5; t < z.eins + 1.2; t += .5) F.klang(t, 'stift', .28 + r() * .15);
  teile.forEach((_, i) => F.klang(z.eins + .3 + i * .5, 'tick', .8)); zahlen.forEach((_, i) => F.klang(z.zwei + .25 + i * .6, 'klick', .8));
  F.klang(licht, 'surren', .6); F.klang(licht + .9, 'ting', .7); F.klang(z.ende + .5, 'stempel', .8);

  const pfeil = (x1, y1, x2, y2, p) => {
    if (p <= 0) return;
    const w = Math.atan2(y2 - y1, x2 - x1), mx = (x1 + x2) / 2, my = (y1 + y2) / 2, l = Math.hypot(x2 - x1, y2 - y1) / 2 * E.aus(p);
    g.beginPath(); g.moveTo(mx - Math.cos(w) * l, my - Math.sin(w) * l); g.lineTo(mx + Math.cos(w) * l, my + Math.sin(w) * l);
    for (const s of [1, -1]) for (const d of [.4, -.4]) { const ex = mx + Math.cos(w) * l * s, ey = my + Math.sin(w) * l * s; g.moveTo(ex, ey); g.lineTo(ex - Math.cos(w + d) * 20 * s, ey - Math.sin(w + d) * 20 * s); }
    g.stroke();
  };

  return (t) => {
    const strich = E.sanft(seg(t, -.7, z.eins + .1)), fein = seg(t, .5, z.eins + 1.2), foto = E.beide(seg(t, licht, licht + .95)), schluss = E.beide(seg(t, z.ende - .1, z.ende + .6));
    g.drawImage(blatt, 0, 0);
    const anfang = 1 - E.beide(seg(t, .3, z.eins)), k = lerp(1 + .015 * Math.sin(t * .7) + .55 * anfang, gross, schluss), dy = lerp(60 * anfang, -260, schluss);
    g.save(); g.translate(cx, cy + dy); g.scale(k, k); g.rotate(.004 * Math.sin(t * .8)); g.translate(-cx, -cy);
    g.lineCap = g.lineJoin = 'round';
    // Hilfslinien und Maßpfeile
    const hilfe = E.aus(seg(t, 0, .8)), weg = 1 - schluss;
    g.globalAlpha = weg; g.strokeStyle = MATT; g.lineWidth = 2.4; g.setLineDash([26, 9, 5, 9]);
    g.beginPath(); g.moveTo(cx, cy - (h / 2 + 90) * hilfe); g.lineTo(cx, cy + (h / 2 + 90) * hilfe); g.moveTo(cx - (b / 2 + 120) * hilfe, cy); g.lineTo(cx + (b / 2 + 120) * hilfe, cy); g.stroke(); g.setLineDash([]);
    const mass = seg(t, z.eins * .4, z.eins * .4 + .7);
    g.strokeStyle = WEISS; g.lineWidth = 3;
    pfeil(x0, y0 + h + 66, x0 + b, y0 + h + 66, mass);
    if (mass > 0) { g.globalAlpha = weg * mass; g.lineWidth = 2; g.beginPath(); for (const x of [x0, x0 + b]) { g.moveTo(x, y0 + h + 12); g.lineTo(x, y0 + h + 82); } g.stroke(); F.text('B', cx, y0 + h + 54, 38, { s: 'Zahl', f: WEISS, an: 'm', deko: true }); }
    // Zeichnung und Foto liegen übereinander, der Lichtstreifen trennt sie
    const kante = lerp(y0 - 60, y0 + h + 60, foto);
    g.globalAlpha = 1;
    if (foto < 1) {
      g.save(); g.beginPath(); g.rect(-200, foto > 0 ? kante : -500, W + 400, 3000); g.clip();
      g.translate(x0, y0);
      g.fillStyle = `rgba(120,170,240,${.16 * fein})`; g.fill(P.umrissPfad(b), 'evenodd');
      g.strokeStyle = WEISS; g.lineWidth = 5; zeichne(g, aussen, strich, 1);
      if (fein > 0) { g.strokeStyle = 'rgba(232,242,255,.86)'; g.lineWidth = 2.6; zeichne(g, innen, fein, 5); }
      g.restore();
    }
    if (foto > 0) {
      g.save(); g.beginPath(); g.rect(-200, -500, W + 400, kante + 500); g.clip();
      g.shadowColor = 'rgba(2,12,40,.45)'; g.shadowBlur = 50; g.shadowOffsetY = 24; P.zeig(cx, cy, b); g.restore();
      if (foto < 1) { const v = g.createLinearGradient(0, kante - 90, 0, kante + 12); v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(.9, 'rgba(225,240,255,.75)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(-200, kante - 90, W + 400, 102); }
    }
    // Hinweise auf die Teile
    teile.forEach((q) => {
      const ab = z.eins + .3 + q.i * .5, p = E.aus(seg(t, ab, ab + .45)), a = weg * (1 - seg(t, licht, licht + .3));
      if (p <= 0 || a <= 0) return;
      const w = Math.atan2(q.ey - q.y, q.ex - q.x), sx = q.x + Math.cos(w) * 13, sy = q.y + Math.sin(w) * 13, unten = q.ty + q.h;
      g.globalAlpha = a; g.strokeStyle = WEISS; g.lineWidth = 3;
      g.beginPath(); g.arc(q.x, q.y, 13 * p, 0, TAU); g.stroke();
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(lerp(sx, q.ex, p), lerp(sy, q.ey, p)); if (p > .6) { g.moveTo(q.tx, unten); g.lineTo(q.tx + q.w * seg(p, .6, 1), unten); } g.stroke();
      F.text(q.name, q.tx, unten - 14, tp, { s: 'Hand', f: WEISS, a: seg(p, .5, 1) * a });
      g.globalAlpha = 1;
    });
    g.restore();

    F.kennung({ s: 'Zahl', g: 400, px: 30, r: 0, voll: [WEISS, BLAU], leer: [null, WEISS, WEISS], linie: 3 });
    // Haken, dann Schriftfeld mit den echten Werten
    const raus = 1 - seg(t, z.ende - .25, z.ende);
    F.absatz(cfg.hook, 62, 364, F.passend(F.zeilen(cfg.hook, 84, 850), 84, 850), 850, { f: WEISS, a: raus, zeile: 1.1, p: 1 });
    const feld = E.aus(seg(t, z.zwei - .1, z.zwei + .4));
    if (feld > 0 && raus > 0) {
      g.save(); g.globalAlpha = raus; g.strokeStyle = WEISS; g.lineWidth = 4; g.fillStyle = 'rgba(16,48,104,.9)';
      g.beginPath(); g.rect(60, 1352, 860 * feld, 176); g.fill(); g.stroke();
      zahlen.forEach(([zahl, einheit, wozu], i) => {
        const x = 60 + i * 860 / zahlen.length, breit = 860 / zahlen.length, p = seg(t, z.zwei + .25 + i * .6, z.zwei + .7 + i * .6);
        if (i && feld > .9) { g.beginPath(); g.moveTo(x, 1352); g.lineTo(x, 1528); g.stroke(); }
        if (p <= 0) return;
        const satz = `${zahl} ${einheit}`, px = F.passend(satz, 62, breit - 36, { s: 'Zahl' });
        F.absatz(satz, x + 20, 1420, px, 999, { s: 'Zahl', f: WEISS, p, art: 'tippen' });
        const klein = F.zeilen(wozu, 30, breit - 34, { s: 'Hand' });
        klein.slice(0, 2).forEach((w, n) => F.text(w, x + 20, 1466 + n * 36, 30, { s: 'Hand', f: 'rgba(226,238,255,.95)', a: p }));
      });
      g.restore();
    }
    if (t >= z.ende) F.tafel(t, { ab: z.ende + .15, x: 62, y: 1134, b: 850, name: { s: 'Hand', px: 54, f: WEISS }, preis: { s: 'Chivo', g: 800, px: 172, f: WEISS }, knopf: { s: 'Chivo', bg: WEISS, f: BLAU, r: 0 }, versand: { s: 'Hand', px: 40, f: WEISS } });
  };
}
