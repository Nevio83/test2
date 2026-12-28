// Schattenrisse im Takt: schwarze Figuren vor der Abendsonne, unten spiegelt sich alles im Wasser. Farbe hat nur das Produkt.

import { W, H, E, seg, clamp, lerp, TAU, flaeche, gemalt, wuerfel } from '../film.js';
import { schattenriss, HALTUNG } from '../figur.js';
import { produkt } from '../produkt.js';

const DUNKEL = '#170A1C';
const HIMMEL = [['#4B1B6B', '#B82C74', '#F0643C', '#FFC24A'], ['#1E2A6B', '#7A3B9C', '#E85A6B', '#FFB65C'], ['#5A1A4A', '#D43A4F', '#FF8A3C', '#FFD968']];

export async function baue(F) {
  await F.schriften({ Breit: 'archivo-black-400', Text: ['josefin-sans-600', '600'] });
  const { cfg, g, z } = F, P = await produkt(F), r = wuerfel(F.saat + 3), T = { s: 'Breit', g: 400 }, S = { s: 'Text', g: 600 }, B = F.schlag, UFER = 1330, art = cfg.gruppe, vorher = (t) => t < z.eins;
  const farben = HIMMEL[(F.saat + cfg.id) % 3], { b: pb, dreh } = P.stell(560, 620), ph = pb * (Math.abs(Math.sin(dreh)) + P.v * Math.cos(dreh));
  const himmel = gemalt(W, UFER, (q) => { const v = q.createLinearGradient(0, 0, 0, UFER); farben.forEach((f, i) => v.addColorStop([0, .42, .76, 1][i], f)); q.fillStyle = v; q.fillRect(0, 0, W, UFER); for (let i = 0; i < 26; i++) { const y = 130 + r() * 900, b = r.von(200, 700), x = r() * W - b / 2; const w = q.createLinearGradient(x, 0, x + b, 0), c = r() < .5 ? '255,220,170' : '60,16,70'; w.addColorStop(0, `rgba(${c},0)`); w.addColorStop(.5, `rgba(${c},${r.von(.08, .3)})`); w.addColorStop(1, `rgba(${c},0)`); q.fillStyle = w; q.beginPath(); q.ellipse(x + b / 2, y, b / 2, r.von(5, 18), 0, 0, TAU); q.fill(); } });
  const schilf = Array.from({ length: 34 }, (_, i) => ({ x: r() * W, h: r.von(180, 520), w: r.von(4, 9), n: r.von(-.12, .12), p: r() * 6, kolben: i % 3 === 0 })), bandfarbe = ['#FF9A7E', '#FF7FA8', '#FF4F9A', '#E558C8', '#BE6BE6'], spiegel = flaeche(W / 2, UFER / 2).getContext('2d'), strahler = cfg.id === 114 ? ['#FF3B4E', '#38E07B', '#3F7BFF', '#FFFFFF'] : art === 'jubel' && ['#FFE9A8', '#FFFFFF', '#FFD0B0', '#FFFFFF'];
  // Was die Leute tun, bis das Produkt in der Sonne steht, und danach. u läuft je Takt, i ist der Platz in der Reihe.
  const GRUPPE = {
    tanz: (u, i) => HALTUNG.tanzen(u * (i % 2 ? 1 : .5) + i * .23, i % 4),
    weg: (u, i, t) => (vorher(t) ? HALTUNG.gehen(u * .9 + i * .29) : i === 1 || i === 3 ? HALTUNG.jubeln(u * .5 + i * .2) : { ...HALTUNG.zeigen(), arme: [[1.9 + .06 * Math.sin(u * TAU), .1], [-.1, .15]] }),
    jubel: (u, i, t) => { const s = Math.sin(u * TAU + i * .5); return vorher(t) ? { arme: [[2.75 + .28 * s, .12], [-2.55 + .28 * s, -.12]], beine: [[.16, .04], [-.16, .04]], lehnen: .09 * s, kopf: .06 * s } : { ...HALTUNG.jubeln(u + i * .13), hoch: .1 * Math.max(0, Math.sin((u + i * .13) * TAU)) }; },
    lauf: (u, i, t) => (vorher(t) ? HALTUNG.rennen(u * 1.6 + i * .31) : i % 2 ? HALTUNG.jubeln(u + i * .2) : { arme: [[1.6, 1.5], [1.2, 1.7]], beine: [[.25, .1 + .1 * Math.sin(u * TAU)], [-.7, .15]], lehnen: .12 }),
    band: (u, i) => { const d = (1 - Math.cos(u * TAU + (i % 2 ? Math.PI : 0))) / 2; return i % 3 === 1 ? { arme: [[1.5 + .1 * d, .1], [-1.5 - .1 * d, -.1]], beine: [[.24, .08], [-.24, .08]], lehnen: 0 } : { arme: [[lerp(.5, 2.7, 1 - d), lerp(2, .2, 1 - d)], [lerp(.3, 2.5, 1 - d), lerp(2.1, .3, 1 - d)]], beine: [[.18 + .95 * d, .1 + 1.65 * d], [.02 + .8 * d, .1 + 1.6 * d]], lehnen: .4 * d }; }
  }[art];
  const plaetze = art === 'lauf' ? [[170, .9], [440, 1], [720, .94], [960, .8]] : [[120, .82], [320, 1], [545, .9], [760, 1.03], [960, .84]];
  const figuren = (t, weit) => plaetze.forEach(([x, s], i) => {
    const u = t / (B * 2), gross = 560 * s * lerp(1, .8, weit), seite = x < 491 ? -1 : 1, px = x + seite * weit * [150, 110, 0, 110, 150][Math.min(i, 4)] + (!vorher(t) ? 0 : art === 'lauf' ? ((t * 60) % 200) - 100 : art === 'weg' ? (t - z.eins) * 44 : 0), h = GRUPPE(u, i, t), vorn = Math.abs(x - 491) < 80 && weit > .3, um = art === 'weg' ? !vorher(t) && x > 491 : i % 2 === 1; if (vorn) return;
    const k = schattenriss(g, px, UFER + 26 + (i % 2) * 14, gross, h, { farbe: DUNKEL, dick: .95, spiegel: um, nach: (q, kk) => { const [a, b] = kk.kopfbei; if (i % 2) { q.beginPath(); q.ellipse(a - gross * .035, b + gross * .03, gross * .055, gross * .09, .2 - .3 * Math.sin(u * TAU), 0, TAU); q.fill(); } } });
    if (art === 'band') { const m = ([a, b]) => [px + (um ? -1 : 1) * a, UFER + 26 + (i % 2) * 14 + b], fuss = k.j.beine.map((b) => m([b[2][0] * gross, b[2][1] * gross])), hand = k.haende.map(m); g.strokeStyle = bandfarbe[i % 5]; g.lineWidth = 11; g.lineCap = g.lineJoin = 'round'; g.beginPath(); if (i % 3 === 1) { g.moveTo(...hand[0]); g.quadraticCurveTo((hand[0][0] + hand[1][0]) / 2, (hand[0][1] + hand[1][1]) / 2 + 26, ...hand[1]); } else { g.moveTo(...fuss[0]); g.lineTo(...hand[0]); g.lineTo(...hand[1]); g.lineTo(...fuss[1]); g.closePath(); } g.stroke(); }
  });
  F.klang(0, 'wind', .4); for (let t = B * 2; t < z.eins; t += B * 2) F.klang(t, 'schlag', .3); F.klang(z.eins - .8, 'steigt', .5); F.klang(z.eins, 'aufprall', .7); F.klang(z.eins + .05, 'schimmer', .6); cfg.fakten.slice(0, 3).forEach((_, i) => F.klang(z.zwei + .1 + i * 2 * B, 'pop', .7)); F.klang(z.ende, 'platsch', .4); F.klang(z.ende + .4, 'kling', .6);
  const haken = F.satz(cfg.hook, 116, 860, 330, T), lage = F.satz(cfg.lage, 116, 860, 330, T), name = F.satz(`${cfg.der} ${cfg.wort}`, 104, 860, 125, T);

  return (t) => {
    const drin = E.wucht(seg(t, z.eins - .05, z.eins + .5)), schluss = E.beide(seg(t, z.ende - .1, z.ende + .5)), puls = Math.max(0, 1 - ((t / B) % 1) * 2.4), sy = lerp(lerp(1010, 880, drin), 700, schluss), sr = lerp(300, 372, drin) + 7 * puls;
    const oben = () => {
      g.drawImage(himmel, 0, 0); const v = g.createRadialGradient(491, sy, sr * .6, 491, sy, sr * 2.3); v.addColorStop(0, 'rgba(255,236,170,.75)'); v.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = v; g.fillRect(0, 0, W, UFER);
      const s = g.createLinearGradient(0, sy - sr, 0, sy + sr); s.addColorStop(0, '#FFF6CF'); s.addColorStop(1, '#FFC552'); g.fillStyle = s; g.beginPath(); g.arc(491, sy, sr, 0, TAU); g.fill();
      if (strahler && drin > 0) { g.save(); g.globalCompositeOperation = 'screen'; for (let i = 0; i < 8; i++) { const an = (Math.floor(t / B) + i) % 4, w = -Math.PI / 2 + (i - 3.5) * .3 + .22 * Math.sin(t * 2 + i), a = .34 * drin * (1 - schluss * .6) * (.5 + .5 * puls); g.fillStyle = strahler[an]; g.globalAlpha = a; g.beginPath(); g.moveTo(491, sy + ph * .2); g.lineTo(491 + Math.cos(w - .07) * 1500, sy + Math.sin(w - .07) * 1500); g.lineTo(491 + Math.cos(w + .07) * 1500, sy + Math.sin(w + .07) * 1500); g.fill(); } g.restore(); }
      if (drin > 0) { const k = drin * (1 + .022 * puls) * lerp(1, Math.min(1, 560 / ph), schluss); g.save(); g.translate(491, sy + (1 - drin) * 300); g.scale(k, k); g.shadowColor = 'rgba(80,10,40,.45)'; g.shadowBlur = 40; g.shadowOffsetY = 14; P.zeig(0, 0, pb, { dreh }); g.restore(); }
      if (schluss < 1) { g.save(); g.globalAlpha = 1 - schluss; figuren(t, drin); g.restore(); }
    };
    g.save(); g.beginPath(); g.rect(0, 0, W, UFER + 60); g.clip(); oben(); g.restore();
    // Spiegelung in Streifen
    g.save(); g.fillStyle = farben[0]; g.fillRect(0, UFER, W, H - UFER); spiegel.drawImage(F.c, 0, 0, W, UFER, 0, 0, W / 2, UFER / 2); for (let y = 0; y < H - UFER; y += 9) { const q = y / (H - UFER), dx = Math.sin(y * .09 + t * 3.4) * (3 + 15 * q) + Math.sin(y * .031 - t * 2.1) * 7; g.drawImage(spiegel.canvas, 0, Math.max(0, UFER - y * 1.18 - 10) / 2, W / 2, 4.5, dx - 12, UFER + y, W + 24, 9.6); } const w = g.createLinearGradient(0, UFER, 0, H); w.addColorStop(0, 'rgba(40,8,50,.18)'); w.addColorStop(1, 'rgba(24,6,34,.78)'); g.fillStyle = w; g.fillRect(0, UFER, W, H - UFER); g.fillStyle = 'rgba(255,226,170,.5)'; const q = wuerfel(6); for (let i = 0; i < 40; i++) { const y = UFER + 14 + q() ** 1.5 * 480, b = q.von(20, 130), a = .3 + .7 * Math.abs(Math.sin(t * 1.7 + i)); g.globalAlpha = a * .5; g.fillRect(491 + (q() - .5) * 620 - b / 2, y, b, 3.4); } g.restore();
    if (schluss < 1) { g.save(); g.globalAlpha = 1 - schluss; g.beginPath(); g.rect(0, UFER, W, 90); g.clip(); figuren(t, drin); g.restore(); }
    for (const h of schilf) { const n = h.n + .05 * Math.sin(t * 1.4 + h.p), hh = h.h * lerp(1, .6, schluss), x1 = h.x + n * hh, y1 = H - hh; g.strokeStyle = g.fillStyle = '#0F0613'; g.lineWidth = h.w; g.lineCap = 'round'; g.beginPath(); g.moveTo(h.x, H + 10); g.quadraticCurveTo(h.x + n * hh * .3, H - hh * .5, x1, y1); g.stroke(); if (h.kolben) { g.beginPath(); g.ellipse(x1, y1 + 30, 10, 38, n, 0, TAU); g.fill(); } }
    if (schluss > 0) { const v = g.createLinearGradient(0, 960, 0, 1560); v.addColorStop(0, 'rgba(40,8,48,0)'); v.addColorStop(.32, 'rgba(40,8,48,.72)'); v.addColorStop(1, 'rgba(30,6,38,.82)'); g.save(); g.globalAlpha = schluss; g.fillStyle = v; g.fillRect(0, 960, W, H - 960); g.restore(); }
    const HELL = { ...T, f: '#FFF4DC', sch: [5, 6, 'rgba(60,6,50,.55)'] }, zeig = (q, a, p = 1) => q.zl.forEach((s, i) => F.text(s, 56, 296 + q.px * .84 + i * q.px * 1.05 + (1 - p) * 30, q.px, { ...HELL, a }));
    if (t < z.lage) zeig(haken, 1 - seg(t, z.lage - .15, z.lage)); else if (t < z.eins) zeig(lage, Math.min(seg(t, z.lage, z.lage + .15), 1 - seg(t, z.eins - .15, z.eins)), E.aus(seg(t, z.lage, z.lage + .4))); else if (t < z.ende) zeig(name, seg(t, z.eins + .1, z.eins + .3) * (1 - seg(t, z.ende - .2, z.ende)), E.aus(seg(t, z.eins + .1, z.eins + .5)));
    if (t >= z.zwei && t < z.ende) cfg.fakten.slice(0, 3).forEach((s, i) => { const ab = z.zwei + .1 + i * 2 * B, p = E.feder(seg(t, ab, ab + .45)), a = 1 - seg(t, z.ende - .2, z.ende); if (p <= 0) return; const px = F.passend(s, 60, 760, T), b = F.breite(s, px, T) + 60; g.save(); g.translate(56, 1286 + i * 92); g.scale(p, p); g.globalAlpha = a; g.fillStyle = DUNKEL; g.fillRect(0, -40, b, 80); F.text(s, 30, px * .35, px, { ...T, f: farben[3] }); g.restore(); });
    if (t >= z.ende) F.tafel(t, { ab: z.ende + .2, x: 56, y: 1176, u: 1512, b: 850, name: { ...T, px: 58, f: '#FFF4DC', sch: [4, 5, 'rgba(60,6,50,.6)'] }, preis: { ...T, px: 164, f: '#FFF4DC', sch: [6, 7, 'rgba(60,6,50,.6)'] }, knopf: { ...T, px: 46, bg: DUNKEL, f: farben[3], r: 0 }, versand: { ...S, px: 42, f: '#FFF4DC', sch: [3, 4, 'rgba(40,4,40,.8)'] } });
    F.kennung({ ...S, px: 29, hoch: .29, r: 0, voll: [DUNKEL, '#FFF4DC'], leer: ['rgba(23,10,28,.35)', '#FFF4DC', '#FFF4DC'] });
  };
}
