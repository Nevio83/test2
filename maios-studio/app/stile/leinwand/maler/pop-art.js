// Pop-Art: eine Wand voller Drucke des Produkts. Felder klappen im Takt in andere Farben, die Kamera zieht aus einem Feld heraus.

import { W, H, E, seg, clamp, lerp, TAU, gemalt, wuerfel } from '../film.js';
import { zacken } from '../form.js';
import { produkt } from '../produkt.js';

const INK = '#17141A';
// [Grund, Punkte im Grund, dunkel, mittel, hell]
const PALETTEN = [['#FFD23F', '#FFB000', '#17141A', '#E8275B', '#FFF4D6'], ['#19B5D6', '#0E93B8', '#1B1464', '#FFD23F', '#FFFFFF'], ['#F0386B', '#CF1F52', '#17141A', '#19B5D6', '#FFE9A8'], ['#FF7A2F', '#E85F12', '#3A0F5C', '#FFD23F', '#FFF6E0'], ['#7B4BD8', '#6337BE', '#17141A', '#FF7AB6', '#E9FFE0'], ['#8FD14F', '#74B836', '#0F3D2E', '#FF5A4E', '#FFFBE0'], ['#FFF1DC', '#F7D9B0', '#17141A', '#2F6BFF', '#FFD23F'], ['#FF8FC0', '#F46BA8', '#2B0A3D', '#21C1A6', '#FFFFFF']];

export async function baue(F) {
  await F.schriften({ Comic: 'bangers-400', Text: ['comic-neue-700', '700'] });
  const { cfg, g, z } = F, B = F.schlag, r = wuerfel(F.saat * 7 + cfg.id), fotos = await Promise.all((cfg.fotos || [cfg.foto]).map((a) => produkt(F, a))), P = fotos[0];
  const FB = 360, FH = 480, D = 2.2, SP = 3, ZE = 4;
  const drucke = PALETTEN.map(([grund, punkt, dunkel, mittel, hell], n) => gemalt(FB * D, FH * D, (q) => {
    const S = fotos[n % fotos.length], b = S.passt(262, 372) * D, h = b * S.v, x = (FB * D - b) / 2, y = (FH * D - h) / 2, form = S.umrissPfad(b);
    q.fillStyle = grund; q.fillRect(0, 0, FB * D, FH * D);
    q.fillStyle = punkt; q.beginPath(); const a = 26; for (let j = 0; j * a < FH * D + a; j++) for (let i = 0; i * a < FB * D + a; i++) { const px = i * a + (j % 2 ? a / 2 : 0), py = j * a, rr = 9.5 * clamp(py / (FH * D) * 1.5 - .1); if (rr > .8) { q.moveTo(px + rr, py); q.arc(px, py, rr, 0, TAU); } } q.fill();
    q.save(); q.translate(x + 12 * D / 2.2, y + 12 * D / 2.2); q.fillStyle = dunkel; q.globalAlpha = .9; q.fill(form, 'evenodd'); q.restore(); // Schlagschatten
    q.drawImage(S.stufen(b, [dunkel, mittel, hell], { grenzen: [.34, .7], weich: 2, ton: { ausgleich: .7, relief: .2 } }), x, y);
    q.save(); q.translate(x, y); q.clip(form, 'evenodd'); q.globalAlpha = .85; q.drawImage(S.raster(b, { zelle: 11, winkel: .5, farbe: dunkel, voll: .62, von: .3, bis: .72, ton: { ausgleich: .7 } }), 0, 0); q.restore();
    q.drawImage(S.tusche(b, { farbe: dunkel, sigma: 1.3 }), x, y);
    q.save(); q.translate(x, y); q.strokeStyle = dunkel; q.lineWidth = 9; q.lineJoin = 'round'; q.stroke(form); q.restore();
    q.strokeStyle = INK; q.lineWidth = 9; q.strokeRect(0, 0, FB * D, FH * D);
  }));
  // Je Feld eine Folge von Drucken; geklappt wird schräg über die Wand
  const felder = Array.from({ length: SP * ZE }, (_, i) => { const x = i % SP, y = i / SP | 0; return { x, y, erst: (x * 3 + y * 5 + cfg.id) % 8, sprung: 3 + 2 * (x % 2), welle: (x + y) % 4 }; });
  const fakten = cfg.fakten.slice(0, 3), je = (z.ende - z.zwei) / fakten.length;
  F.klang(.02, 'stempel', .7); for (let t = B * 2; t < z.ende; t += B * 2) F.klang(t, 'karton', .35); F.klang(z.eins, 'whoosh', .6); fakten.forEach((_, i) => F.klang(z.zwei + i * je, 'pop', .9)); F.klang(z.ende, 'stempel', .8); F.klang(z.ende + .6, 'plopp', .6);

  const feld = (f, t) => {
    const takt = Math.max(0, t / B - f.welle * .25), n = Math.floor(takt / 2), p = clamp((takt - n * 2) * 1.6), nr = (k) => (f.erst + k * f.sprung) % 8, dreh = E.beide(p), vor = n && p < .5;
    const s = n ? Math.abs(Math.cos(dreh * Math.PI)) : 1, bild = drucke[nr(vor ? n - 1 : n)];
    g.fillStyle = PALETTEN[nr(vor ? n - 1 : n)][1]; g.fillRect(f.x * FB, f.y * FH, FB, FH);
    g.drawImage(bild, f.x * FB + FB / 2 * (1 - s), f.y * FH, FB * s, FH);
    if (s < 1) { g.fillStyle = `rgba(20,16,30,${.45 * (1 - s)})`; g.fillRect(f.x * FB + FB / 2 * (1 - s), f.y * FH, FB * s, FH); }
  };
  // Sprechblase mit Zacken
  const knall = (s, x, y, breit, p, f, dreh, saat) => {
    const zl = F.zeilen(s, 104, breit), px = F.passend(zl, 104, breit), a = Math.max(...zl.map((q) => F.breite(q, px))) / 2 + 100, b = zl.length * px * .55 + 86;
    g.save(); g.translate(x, y); g.rotate(dreh + .02 * Math.sin(saat * 9 + p * 3)); g.scale(E.feder(p), E.feder(p));
    for (const [d, c] of [[16, INK], [0, f]]) { g.fillStyle = c; g.save(); g.translate(d, d); g.scale(1, b / a); zacken(g, 0, 0, a * .92, a * 1.18, 15, { saat }); g.fill(); g.restore(); if (!d) { g.save(); g.scale(1, b / a); zacken(g, 0, 0, a * .92, a * 1.18, 15, { saat }); g.restore(); g.strokeStyle = INK; g.lineWidth = 9; g.lineJoin = 'round'; g.stroke(); } }
    zl.forEach((q, i) => F.text(q, 0, (i - (zl.length - 1) / 2) * px * .98 + px * .36, px, { an: 'm', f: INK }));
    g.restore();
  };

  return (t) => {
    // Kamera: von einem Feld auf die ganze Wand, zum Schluss auf die Mitte
    const raus = E.beide(seg(t, .5, z.eins * .85)), k = lerp(2.86, 1, raus) * (1 + .03 * Math.sin(t * .8) + .03), mx = lerp(FB * 1.5, W / 2, raus), my = lerp(FH * 1.42, H / 2, raus), schluss = E.wucht(seg(t, z.ende - .1, z.ende + .5));
    g.fillStyle = INK; g.fillRect(0, 0, W, H);
    g.save(); g.translate(lerp(W / 2, W / 2, raus), H / 2); g.rotate(lerp(0, -.035, raus)); g.scale(k * lerp(1, 1.06, raus), k * lerp(1, 1.06, raus)); g.translate(-mx, -my);
    felder.forEach((f) => feld(f, t)); g.restore();
    const px = F.passend(F.zeilen(cfg.hook, 170, 830), 170, 830), haken = 1 - E.ein(seg(t, z.eins - .3, z.eins));
    if (haken > 0) { // Haken als Schild, von Anfang an lesbar
      const zl = F.zeilen(cfg.hook, 170, 830), hh = zl.length * px * .98 + 64, bb = Math.max(...zl.map((q) => F.breite(q, px))) + 84;
      g.save(); g.translate(48 - (1 - haken) * 1200, 288); g.rotate(-.025);
      for (const [d, f] of [[14, INK], [0, '#FFD23F']]) { g.fillStyle = f; g.fillRect(d, d, bb, hh); } g.strokeStyle = INK; g.lineWidth = 9; g.strokeRect(0, 0, bb, hh);
      zl.forEach((q, i) => F.text(q, 42, 30 + px * .86 + i * px * .98, px, { f: INK })); g.restore();
    }
    if (t >= z.eins && t < z.ende) {
      const aus = 1 - seg(t, z.zwei - .2, z.zwei);
      if (aus > 0) knall(cfg.wort, 491, 1250, 640, clamp(seg(t, z.eins, z.eins + .5) * 1) * aus, '#FFFFFF', -.05, 3);
      if (t >= z.zwei) { const i = Math.min(fakten.length - 1, Math.floor((t - z.zwei) / je)), ab = z.zwei + i * je; knall(fakten[i], [470, 520, 480][i], [620, 980, 1260][i], 600, seg(t, ab, ab + .45), ['#FFD23F', '#19D3C5', '#FF8FC0'][i], [-.07, .05, -.04][i], 5 + i); }
    }
    if (schluss > 0) { // Die Mitte klappt auf: echtes Foto auf Gelb
      const y0 = 284, hh = 1252;
      g.save(); g.translate(0, (1 - schluss) * 1500);
      g.fillStyle = INK; g.fillRect(56, y0 + 16, 870, hh); g.fillStyle = '#FFD23F'; g.fillRect(40, y0, 870, hh);
      g.save(); g.beginPath(); g.rect(40, y0, 870, hh); g.clip(); g.fillStyle = '#FFB000'; g.beginPath(); for (let j = 0; j < 40; j++) for (let i = 0; i < 34; i++) { const q = 11 * clamp(1 - j / 24); if (q > 1) { const x = 40 + i * 28 + (j % 2 ? 14 : 0), y = y0 + j * 28; g.moveTo(x + q, y); g.arc(x, y, q, 0, TAU); } } g.fill(); g.restore();
      g.strokeStyle = INK; g.lineWidth = 10; g.strokeRect(40, y0, 870, hh);
      const S = fotos[0], b = S.passt(640, 610) * (1 + .02 * Math.sin(t * 2.4));
      g.save(); g.translate(475, y0 + 362); g.rotate(-.03 + .02 * Math.sin(t * 1.7)); g.save(); g.translate(-b / 2 + 14, -b * S.v / 2 + 14); g.fillStyle = INK; g.fill(S.umrissPfad(b), 'evenodd'); g.restore(); S.zeig(0, 0, b); g.restore();
      g.restore();
      F.tafel(t, { ab: z.ende + .3, x: 84, y: 1090, u: 1500, b: 790, name: { s: 'Text', g: 700, px: 54, f: INK }, preis: { px: 210, f: '#E8275B', k: [INK, 16], sch: [9, 9, INK] }, knopf: { px: 62, bg: INK, f: '#FFD23F', r: 0, h: 100 }, versand: { s: 'Text', g: 700, px: 38, f: INK }, preisAb: .98 });
    }
    F.kennung({ s: 'Text', g: 700, px: 30, r: 0, voll: [INK, '#fff'], leer: ['#fff', INK, INK], linie: 5 });
  };
}
