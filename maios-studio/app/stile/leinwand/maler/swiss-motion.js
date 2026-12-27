// Schweizer Plakat: Weiß, Schwarz, ein Rot. Raster, Balken auf dem Schlag, riesige Zahlen, die aus dem Bild laufen, am Ende ein fertiges Plakat.

import { W, H, E, seg, lerp, TAU, wuerfel } from '../film.js';
import { produkt } from '../produkt.js';

const ROT = '#E1251B', SCHWARZ = '#111111', GRAU = '#C9C9C4', WEISS = '#FBFBF9';

export async function baue(F) {
  await F.schriften({ Chivo: ['/schriften/chivo-latin.woff2', '400 800'] });
  const { cfg, g, z } = F, P = await produkt(F), r = wuerfel(F.saat * 5 + cfg.id), B = F.schlag, S = 135, FETT = { g: 800, lauf: -.045 };
  const grau = P.stufen(P.passt(760, 900) * 1.4, ['#111111', '#3A3A3A', '#7C7C7A', '#BDBDB8', '#F2F2EF'], { weich: 1.6, ton: { ausgleich: .5 } });
  // Balken im Raster: je Schlag springt einer weiter
  const balken = Array.from({ length: 9 }, (_, i) => ({ x: r.ganz(5) * S, y: (2 + i * 1.35 | 0) * S, b: (1 + r.ganz(3)) * S, h: r.aus([S / 2, S, S]), f: r.aus([SCHWARZ, SCHWARZ, GRAU]), w: r.aus([-1, 1]) }));
  const zahlen = cfg.zahlen.slice(0, 3), je = (z.ende - z.zwei) / zahlen.length;
  const hakenZeilen = F.zeilen(cfg.hook, 190, 860, FETT), hpx = Math.min(190, F.passend(hakenZeilen, 190, 860, FETT));
  for (let t = 0; t < z.eins; t += B * 2) F.klang(t, 'klack', .55); F.klang(.02, 'stempel', .7); F.klang(z.eins, 'whoosh', .7);
  zahlen.forEach((_, i) => { F.klang(z.zwei + i * je, 'stempel', .8); F.klang(z.zwei + i * je + .3, 'whoosh', .4); }); F.klang(z.ende, 'whoosh', .7); F.klang(z.ende + .5, 'klack', .8);
  const auf = (t, ab, d = .5) => E.wucht(seg(t, ab, ab + d));
  const raster = (a) => { g.save(); g.globalAlpha = a; g.strokeStyle = '#B9B9B4'; g.lineWidth = 1.5; g.beginPath(); for (let x = 56; x < W; x += S) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = 60; y < H; y += S) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke(); g.restore(); };
  const kreis = (x, y, q, f = ROT) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, Math.max(0, q), 0, TAU); g.fill(); };

  return (t) => {
    g.fillStyle = WEISS; g.fillRect(0, 0, W, H);
    const takt = Math.floor(t / B), im = E.wucht(seg(t - takt * B, 0, B * .8));
    if (t < z.eins) { // Haken: Schrift, Balken, roter Kreis
      raster(.55);
      const raus = E.ein(seg(t, z.eins - .3, z.eins));
      balken.forEach((q, i) => { const n = Math.max(0, takt - i % 3), schub = ((n >> 1) + (n % 2 ? im : 0)) * S * q.w, x = 56 + ((q.x + schub) % (S * 8) + S * 8) % (S * 8) - S, da = auf(t, i * .06 - .25, .35); g.fillStyle = q.f; g.globalAlpha = .96; if (i > 3) g.fillRect(x - raus * 900 * q.w, 60 + q.y, q.b * da, q.h); g.globalAlpha = 1; });
      const kr = 300 * (1 + .03 * Math.sin(t * 5)) * auf(t, -.3, .6), kx = lerp(860, 700, E.beide(seg(t, 0, z.eins))), ky = lerp(1330, 1180, E.beide(seg(t, 0, z.eins)));
      kreis(kx, ky, kr + raus * 1900);
      if (raus < .5) { g.save(); g.beginPath(); g.arc(kx, ky, kr, 0, TAU); g.clip(); g.globalCompositeOperation = 'multiply'; const pb = P.passt(620, 760) * lerp(1.7, 1.35, seg(t, 0, z.eins)); g.imageSmoothingQuality = 'high'; g.drawImage(grau, kx - pb / 2, ky - pb * P.v / 2, pb, pb * P.v); g.restore(); }
      hakenZeilen.forEach((s, i) => { const p = auf(t, i * .12 - .5, .5); g.save(); g.beginPath(); g.rect(0, 300 + i * hpx * .98 + hpx * .02 - 20, W, hpx * 1.16); g.clip(); F.text(s, 48 - raus * 1200, 300 + (i + .84) * hpx * .98 + (1 - p) * hpx, hpx, { ...FETT, f: SCHWARZ }); g.restore(); });
    } else if (t < z.zwei) { // Produkt schwarzweiß auf dem roten Kreis, daneben kleine Angaben im Raster
      const p = auf(t, z.eins, .7), q = seg(t, z.eins, z.zwei), raus = E.ein(seg(t, z.zwei - .3, z.zwei));
      raster(.55 * p);
      const kr = lerp(1500, 395, p); kreis(lerp(491, 560, p), 900, kr);
      const pb = P.passt(700, 860);
      g.save(); g.translate(500 + 14 * Math.sin(q * 3), 900); g.scale(lerp(1.25, 1, p) * (1 + .05 * q), lerp(1.25, 1, p) * (1 + .05 * q)); g.imageSmoothingQuality = 'high'; g.drawImage(grau, -pb / 2, -pb * P.v / 2, pb, pb * P.v); g.restore();
      const farbig = seg(t, z.eins + 2 * B, z.eins + 2 * B + .5); // Farbe läuft wie eine Druckwalze von links hinein
      if (farbig > 0) { g.save(); g.beginPath(); g.rect(0, 0, W * E.beide(farbig), H); g.clip(); g.translate(500 + 14 * Math.sin(q * 3), 900); g.scale(1 + .05 * q, 1 + .05 * q); P.zeig(0, 0, pb); g.restore(); if (farbig < 1) { g.fillStyle = SCHWARZ; g.fillRect(W * E.beide(farbig) - 9, 300, 18, 1240); } }
      const px = F.passend(`${cfg.wort}`, 150, 860, FETT);
      F.text(cfg.wort, 48 - raus * 1200, 412, px, { ...FETT, f: SCHWARZ, a: auf(t, z.eins + .15) });
      cfg.schritte.slice(0, 3).forEach((s, i) => { const a = auf(t, z.eins + .5 + i * B * 2, .4); if (a <= 0) return; const y = 1404 + i * 56; g.fillStyle = SCHWARZ; g.fillRect(56, y - 34, 40 * a, 40); F.text(String(i + 1), 76, y - 4, 30, { g: 800, f: WEISS, an: 'm', a }); F.text(s, 118 + (1 - a) * 80, y, F.passend(s, 44, 790, { g: 500 }), { g: 500, f: SCHWARZ, a: a * (1 - raus) }); });
    } else if (t < z.ende) { // Zahlen, so groß es geht
      const i = Math.min(zahlen.length - 1, Math.floor((t - z.zwei) / je)), ab = z.zwei + i * je, [zahl, einheit, wozu] = zahlen[i], p = auf(t, ab, .45), q = seg(t, ab, ab + je), weg = E.ein(seg(t, ab + je - .22, ab + je)), gruende = [[ROT, WEISS, SCHWARZ], [SCHWARZ, WEISS, ROT], [WEISS, SCHWARZ, ROT]], [grund, schrift, akz] = gruende[(i + cfg.id) % 3];
      g.fillStyle = grund; g.fillRect(0, 0, W, H);
      g.globalAlpha = .28; raster(.5); g.globalAlpha = 1;
      const px = F.passend(zahl, 860, 1010, { g: 800, lauf: -.06 }), y = 700 + px * .36;
      g.save(); g.translate((1 - p) * 900 * (i % 2 ? -1 : 1) - weg * 1300 * (i % 2 ? -1 : 1), 0); g.translate(491, y); g.scale(1 + .04 * q, 1 + .04 * q); g.translate(-491, -y);
      F.text(zahl, 491, y, px, { g: 800, lauf: -.06, an: 'm', f: schrift, deko: px > 700 }); g.restore();
      g.fillStyle = akz; g.fillRect(56, 1142, 814 * auf(t, ab + .12, .5) * (1 - weg), 26);
      const ex = F.passend(einheit, 150, 860, FETT);
      F.text(einheit, 48, 1312 + (1 - auf(t, ab + .15)) * 60, ex, { ...FETT, f: schrift, a: auf(t, ab + .15) * (1 - weg) });
      F.absatz(wozu, 56, 1396, 56, 850, { g: 500, f: schrift, p: seg(t, ab + .3, ab + .7), a: 1 - weg });
    } else { // Fertiges Plakat
      const p = auf(t, z.ende, .6), pb = P.passt(560, 660);
      raster(.55);
      kreis(640, 640, 390 * p); g.fillStyle = SCHWARZ;
      [[0, 0, 2], [2, 1, 1], [3, 2, 1]].forEach(([x, y, b], i) => g.fillRect(56 + x * S, 330 + y * S, b * S * auf(t, z.ende + .1 + i * .08), S));
      g.fillStyle = GRAU; g.fillRect(56, 330 + 3 * S, S * 2 * auf(t, z.ende + .2), S);
      g.save(); g.translate(600, 680 + (1 - p) * 500); g.scale(1 + .012 * Math.sin(t * 2), 1 + .012 * Math.sin(t * 2)); P.zeig(0, 0, pb); g.restore();
      F.tafel(t, { ab: z.ende + .2, x: 52, y: 1130, b: 860, name: { g: 700, px: 54, f: SCHWARZ, lauf: -.02 }, preis: { px: 200, f: SCHWARZ, lauf: -.05 }, knopf: { bg: ROT, r: 0 }, versand: { f: SCHWARZ }, auftritt: (q) => ({ dx: -60 * (1 - E.wucht(q)), a: q > 0 ? 1 : 0 }) });
    }
    const dunkel = t >= z.zwei && t < z.ende && [1, 1, 0][(Math.min(zahlen.length - 1, Math.floor((t - z.zwei) / je)) + cfg.id) % 3];
    F.kennung({ r: 0, voll: dunkel ? [WEISS, SCHWARZ] : [SCHWARZ, WEISS], leer: [dunkel ? null : WEISS, dunkel ? WEISS : SCHWARZ, dunkel ? WEISS : SCHWARZ] });
  };
}
