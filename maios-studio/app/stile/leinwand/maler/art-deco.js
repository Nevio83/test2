// Art déco: Gold auf Schwarz wie im Theater von 1925. Fächer gehen auf dem Schlag auf, dahinter steht das Produkt im Rampenlicht.

import { W, H, E, seg, clamp, lerp, TAU, gemalt, wuerfel } from '../film.js';
import { koernung } from '../bild.js';
import { produkt } from '../produkt.js';

const GOLD = ['#7A5415', '#E9C46A', '#FFF1BE', '#C99A3A', '#8A6320'], CREME = '#F6E7BE', SCHWARZ = '#0E0C0B';

export async function baue(F) {
  await F.schriften({ Theater: 'limelight-400', Schild: ['josefin-sans-600', '600'] });
  const { cfg, g, z } = F, P = await produkt(F), r = wuerfel(cfg.id), B = F.schlag;
  const gold = (q, x0, y0, x1, y1) => { const v = q.createLinearGradient(x0, y0, x1, y1); GOLD.forEach((f, i) => v.addColorStop(i / 4, f)); return v; };
  const b = P.passt(560, 740), h = b * P.v, cx = 491, FF = { s: 'Schild', g: 600, f: CREME }, basis = 1010 - (F.zeilen(cfg.ende.name, 54, 760, FF).length - 1) * 58, cy = 1240 - h / 2, kl = Math.min(1, (basis - 412) / h);
  const kulisse = gemalt(W, H, (q) => {
    q.fillStyle = SCHWARZ; q.fillRect(0, 0, W, H); const v = q.createRadialGradient(cx, 900, 60, cx, 900, 1150); v.addColorStop(0, '#3A2A12'); v.addColorStop(.6, '#17110A'); v.addColorStop(1, '#0A0807'); q.fillStyle = v; q.fillRect(0, 0, W, H);
    q.strokeStyle = 'rgba(233,196,106,.16)'; q.lineWidth = 2; for (let i = 0; i < 72; i++) { const w = i / 72 * TAU; q.beginPath(); q.moveTo(cx + Math.cos(w) * 330, 940 + Math.sin(w) * 330); q.lineTo(cx + Math.cos(w) * 1500, 940 + Math.sin(w) * 1500); q.stroke(); }
    koernung(q, W, H, .07, 3);
  });
  // Rahmen: gestufte Pfeiler links und rechts, oben ein Bogen
  const rahmen = gemalt(W, H, (q) => {
    q.strokeStyle = gold(q, 0, 200, W, 1500);
    for (const [e, lw] of [[0, 9], [20, 3], [34, 3]]) { q.lineWidth = lw; q.beginPath(); const l = 26 + e, re = 956 - e, o = 178 + e, u = 1560 - e; q.moveTo(l, u); q.lineTo(l, o + 90); q.lineTo(l + 34, o + 90); q.lineTo(l + 34, o + 44); q.lineTo(l + 78, o + 44); q.lineTo(l + 78, o); q.lineTo(re - 78, o); q.lineTo(re - 78, o + 44); q.lineTo(re - 34, o + 44); q.lineTo(re - 34, o + 90); q.lineTo(re, o + 90); q.lineTo(re, u); q.closePath(); q.stroke(); }
  });
  /** Fächer mit n Lamellen, auf 0…1 geöffnet, Spitze unten bei (x, y). */
  const faecher = (x, y, q, auf, dreh = 0, n = 13, a = 1) => {
    if (auf <= .01) return;
    const weit = Math.PI * .94 * auf; g.save(); g.translate(x, y); g.rotate(dreh); g.globalAlpha *= a;
    for (let i = 0; i < n; i++) {
      const w0 = -Math.PI / 2 - weit / 2 + weit * i / n, w1 = w0 + weit / n + .006, m = (w0 + w1) / 2, bogen = q * (w1 - w0) / 2;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(w0) * q, Math.sin(w0) * q); g.arc(Math.cos(m) * q, Math.sin(m) * q, Math.max(1, bogen), m - Math.PI / 2, m + Math.PI / 2); g.lineTo(0, 0); g.closePath();
      const v = g.createLinearGradient(Math.cos(w0) * q, Math.sin(w0) * q, Math.cos(w1) * q, Math.sin(w1) * q); v.addColorStop(0, i % 2 ? '#F9E9B8' : '#EBCB7C'); v.addColorStop(1, i % 2 ? '#B98A33' : '#8F6722'); g.fillStyle = v; g.fill(); g.strokeStyle = 'rgba(40,26,6,.8)'; g.lineWidth = 2.4; g.stroke();
      g.strokeStyle = 'rgba(60,38,8,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(Math.cos(m) * q * .3, Math.sin(m) * q * .3); g.lineTo(Math.cos(m) * q * .92, Math.sin(m) * q * .92); g.stroke();
    }
    for (const [k, f] of [[.34, '#1A1208'], [.27, '#E9C46A'], [.2, '#1A1208']]) { g.fillStyle = f; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, q * k, -Math.PI / 2 - weit / 2, -Math.PI / 2 + weit / 2); g.closePath(); g.fill(); }
    g.fillStyle = '#F9E9B8'; g.beginPath(); g.arc(0, 0, q * .07, 0, TAU); g.fill(); g.restore();
  };
  // Vorhang aus Fächern in Schuppen, von unten nach oben
  const schuppen = []; for (let j = 0; j < 7; j++) for (let i = -1; i < 5; i++) schuppen.push({ x: i * 270 + (j % 2 ? 135 : 0), y: 520 + j * 210, j, q: 262 });
  schuppen.sort((a, c) => a.j - c.j);
  const auf0 = z.eins - 1, namen = `${cfg.der} ${cfg.wort}`;
  F.klang(0, 'gloeckchen', .5); for (let j = 0; j < 7; j++) F.klang(auf0 + j * .1, 'wisch', .35); F.klang(z.eins - .1, 'glanz', .8); F.klang(z.eins + .25, 'kling', .6); cfg.fakten.slice(0, 3).forEach((_, i) => F.klang(z.zwei + .15 + i * 2 * B, 'ting', .5)); F.klang(z.ende, 'wisch', .5); F.klang(z.ende + .4, 'kling', .6);
  const text = (s, x, y, px, o = {}) => { const bb = F.breite(s, px, o); g.save(); const a = o.an === 'm' ? x - bb / 2 : x; F.text(s, x, y, px, { ...o, f: gold(g, a - x, -px, a - x + bb, 0) }); g.restore(); };

  return (t) => {
    g.drawImage(kulisse, 0, 0);
    const schluss = E.beide(seg(t, z.ende - .1, z.ende + .6)), k = lerp(1 + .03 * seg(t, z.eins, z.ende), kl, schluss), my = lerp(cy, basis - h * kl / 2, schluss);
    // Strahlen drehen langsam, dahinter öffnen sich im Takt drei große Fächer
    g.save(); g.translate(cx, my + 60); g.rotate(t * .06); g.fillStyle = 'rgba(233,196,106,.09)'; g.beginPath(); for (let i = 0; i < 24; i++) { const w = i / 24 * TAU; g.moveTo(0, 0); g.arc(0, 0, 1500, w, w + TAU / 48); g.closePath(); } g.fill(); g.restore();
    const o = E.wucht(seg(t, z.eins - .2, z.eins + .7)), atem = .94 + .06 * Math.cos(t / B * Math.PI / 2);
    const fy = my + h * k * .5 + 20;
    faecher(cx, fy, lerp(470, 390, schluss) * lerp(.7, 1, o) * 1.22, o * atem, 0, 17, .5);
    for (const s of [-1, 1]) faecher(cx + s * 300, fy + 30, 250, o * atem, s * .3, 9, .85);
    if (o > 0) {
      const v = g.createRadialGradient(cx, my, 30, cx, my, 520); v.addColorStop(0, `rgba(255,236,178,${.62 * o})`); v.addColorStop(.55, `rgba(255,214,120,${.2 * o})`); v.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
      g.fillStyle = '#0B0908'; g.beginPath(); g.ellipse(cx, fy + 10, Math.max(170, b * k * .5) + 60, 40, 0, 0, TAU); g.fill(); g.strokeStyle = gold(g, cx - 260, 0, cx + 260, 0); g.lineWidth = 6; g.stroke(); // Bühne
      g.save(); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 44; g.shadowOffsetY = 18; P.zeig(cx, my + (1 - o) * 240, b * k); g.restore();
      // Lichtkante läuft übers Produkt
      const q = seg((t - z.eins) % 3.2, .3, 1.3); if (q > 0 && q < 1) { g.save(); g.translate(cx - b * k / 2, my - h * k / 2); g.clip(P.umrissPfad(b * k), 'evenodd'); const x = lerp(-200, b * k + 200, q), l = g.createLinearGradient(x - 90, 0, x + 90, 60); l.addColorStop(0, 'rgba(255,240,200,0)'); l.addColorStop(.5, 'rgba(255,244,210,.55)'); l.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = l; g.fillRect(-300, 0, b * k + 600, h * k); g.restore(); }
    }
    // Vorhang
    if (t < z.eins + .4) for (const f of schuppen) { const w = E.beide(seg(t, auf0 + (6 - f.j) * .09, auf0 + (6 - f.j) * .09 + .5)), zu = E.wucht(seg(t, -.7 + (6 - f.j) * .05, .1 + (6 - f.j) * .05)); faecher(f.x, f.y, f.q, zu * (1 - w) * (.97 + .03 * Math.sin(t / B * Math.PI + f.x)), 0, 11, clamp((1 - w) * 5)); }
    g.drawImage(rahmen, 0, 0);
    const weg = 1 - seg(t, auf0 + .1, auf0 + .5), raus = 1 - seg(t, z.ende - .2, z.ende), T = { s: 'Theater', g: 400 };
    if (weg > 0) { const zl = F.zeilen(cfg.hook, 112, 700, T), px = F.passend(zl, 112, 700, T), hh = zl.length * px * 1.12 + 110, y = 850 - hh / 2; g.save(); g.globalAlpha = weg; g.fillStyle = SCHWARZ; g.fillRect(84, y, 814, hh); g.strokeStyle = gold(g, 84, y, 898, y + hh); g.lineWidth = 8; g.strokeRect(84, y, 814, hh); g.lineWidth = 2.5; g.strokeRect(102, y + 18, 778, hh - 36); g.restore(); zl.forEach((s, i) => text(s, 491, y + 56 + px * .84 + i * px * 1.12, px, { ...T, an: 'm', a: weg })); }
    if (o > 0 && raus > 0) {
      const px = F.passend(namen, 104, 700, T), p = E.aus(seg(t, z.eins + .3, z.eins + .9)); text(namen, 491, 380 + (1 - p) * 30, px, { ...T, an: 'm', a: p * raus });
      cfg.fakten.slice(0, 3).forEach((s, i) => { const ab = z.zwei + .15 + i * 2 * B, q = E.aus(seg(t, ab, ab + .45)); if (q <= 0) return; F.text(s, 491, 1384 + i * 54, F.passend(s, 44, 760, FF), { ...FF, an: 'm', a: q * raus }); });
    }
    if (t >= z.ende) F.tafel(t, { ab: z.ende + .15, an: 'm', x: 491, y: 1134, u: 1500, b: 760, name: { ...FF, px: 54, zeile: 1.06 }, preis: { ...T, px: 168, f: '#F3D68A' }, knopf: { ...T, px: 50, f: '#1A1208', r: 0, zeichne: (q, x, y, bb, hh) => { q.fillStyle = gold(q, x, y, x + bb, y + hh); q.fillRect(x, y, bb, hh); q.strokeStyle = '#1A1208'; q.lineWidth = 2; q.strokeRect(x + 8, y + 8, bb - 16, hh - 16); } }, versand: { ...FF, px: 38 } });
    F.kennung({ s: 'Schild', g: 600, px: 28, hoch: .29, y: 202, x: 124, h: 52, r: 0, voll: ['#E9C46A', SCHWARZ], leer: [SCHWARZ, CREME, '#E9C46A'], linie: 3 });
  };
}
