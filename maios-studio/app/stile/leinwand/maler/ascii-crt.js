// Alter Bildschirm: Rauschen, Fehlermeldung, dann baut sich das Produkt Zeichen für Zeichen auf. Die Angaben tippt der Rechner selbst.

import { W, H, E, seg, clamp, lerp, gemalt, wuerfel, TAU } from '../film.js';
import { glut } from '../bild.js';
import { produkt } from '../produkt.js';

const FARBEN = [['#FFB24A', '255,178,74', '#1A0F02'], ['#7CFF8E', '124,255,142', '#02140A'], ['#8FE3FF', '143,227,255', '#03131C']];

export async function baue(F) {
  await F.schriften({ Rohr: 'vt323-400' });
  const { cfg, g, z } = F, P = await produkt(F), r = wuerfel(F.saat * 11 + cfg.id), [HELL, C, DUNKEL] = FARBEN[(F.saat + cfg.id) % 3], leuchte = glut(F, { teiler: 8, weich: 5 });
  const b = P.passt(700, 700), h = b * P.v, cx = 491, cy = 960, ZW = 10.6, ZH = 17.5, spalten = Math.round(b / ZW), art = P.buchstaben(spalten, { seite: ZW / ZH, zeichen: '.:-=+*cs%S#8@', ton: { ausgleich: .7, relief: .35 } });
  const zellen = []; art.forEach((zeile, j) => zeile.forEach(([c, l], i) => { if (c !== ' ') zellen.push({ x: cx - b / 2 + i * ZW, y: cy - h / 2 + j * ZH, c, l, j, i }); }));
  zellen.forEach((q) => { q.ab = z.eins - 1.1 + (q.j / art.length) * 1.3 + r() * .5; q.z = r.ganz(97); });
  // Fertiges Zeichenbild einmal malen, danach nur noch den Aufbau
  const S = 2, bild = gemalt(b * S + 40, h * S + 40, (q) => { q.scale(S, S); q.translate(10, 14); q.font = '19px Rohr'; for (const k of zellen) { q.fillStyle = `rgba(${C},${.45 + .55 * k.l})`; q.fillText(k.c, k.x - cx + b / 2, k.y - cy + h / 2); } });
  const RAUSCH = '01<>/\\|{}[]#$%&*+=?!;:', raster = gemalt(W, H, (q) => { q.fillStyle = 'rgba(0,0,0,.26)'; for (let y = 0; y < H; y += 6) q.fillRect(0, y, W, 2.6); const v = q.createRadialGradient(W / 2, H / 2, 500, W / 2, H / 2, 1180); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)'); q.fillStyle = v; q.fillRect(0, 0, W, H); const s = q.createLinearGradient(0, 100, 600, 900); s.addColorStop(0, 'rgba(255,255,255,.07)'); s.addColorStop(.5, 'rgba(255,255,255,0)'); q.fillStyle = s; q.beginPath(); q.moveTo(40, 120); q.lineTo(760, 120); q.lineTo(240, 1500); q.lineTo(40, 1500); q.fill(); });
  const gehaeuse = gemalt(W, H, (q) => { q.fillStyle = '#17140F'; q.fillRect(0, 0, W, H); const v = q.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(255,240,210,.12)'); v.addColorStop(.1, 'rgba(255,240,210,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)'); q.fillStyle = v; q.fillRect(0, 0, W, H); q.globalCompositeOperation = 'destination-out'; q.fillStyle = '#000'; q.beginPath(); q.roundRect(22, 96, W - 44, 1660, 90); q.fill(); q.globalCompositeOperation = 'source-over'; q.strokeStyle = 'rgba(0,0,0,.9)'; q.lineWidth = 16; q.beginPath(); q.roundRect(22, 96, W - 44, 1660, 90); q.stroke(); q.strokeStyle = `rgba(${C},.16)`; q.lineWidth = 3; q.beginPath(); q.roundRect(32, 106, W - 64, 1640, 84); q.stroke(); for (let i = 0; i < 12; i++) { q.fillStyle = '#0B0906'; q.fillRect(120 + i * 30, 1800, 14, 60); } q.fillStyle = HELL; q.beginPath(); q.arc(940, 1830, 11, 0, TAU); q.fill(); });
  const fest = z.ende - .7, tipp = { s: 'Rohr', f: HELL }, haken = `> ${cfg.hook.replace(/\|/g, ' ')}`, fehler = `FEHLER: ${cfg.lage}`.toUpperCase();
  F.klang(0, 'stoerung', .8); for (let i = 0; i < 9; i++) F.klang(.12 + i * .11, 'tipp', .4); F.klang(z.lage, 'fehler', .8); F.klang(z.lage + F.schlag * 2, 'fehler', .5); for (let i = 0; i < 12; i++) F.klang(z.eins - 1 + i * .13, 'tick', .4);
  cfg.fakten.slice(0, 3).forEach((_, i) => { F.klang(z.zwei + .1 + i * .7, 'pieps', .35); F.klang(z.zwei + .5 + i * .7, 'pixel', .4); }); F.klang(fest, 'stoerung', .5); F.klang(z.ende + .1, 'muenze', .6);
  const tippe = (s, x, y, px, p, o = {}) => { const n = Math.floor(s.length * clamp(p)); F.text(s.slice(0, n), x, y, px, { ...tipp, ...o }); if (n && p < 1) { g.fillStyle = HELL; g.fillRect(x + F.breite(s.slice(0, n), px, tipp) + 6, y - px * .56, px * .38, px * .62); } };

  return (t) => {
    g.fillStyle = DUNKEL; g.fillRect(0, 0, W, H); const v = g.createRadialGradient(500, 900, 50, 540, 960, 1000); v.addColorStop(0, `rgba(${C},.13)`); v.addColorStop(1, `rgba(${C},0)`); g.fillStyle = v; g.fillRect(0, 0, W, H);
    const bildNr = Math.floor(t * 15), wild = wuerfel(bildNr + 5), schluss = E.beide(seg(t, z.ende - .1, z.ende + .5)), zittern = (t < z.eins - .4 && wild() < .3) || (t > fest && t < fest + .5) ? wild.von(-22, 22) : 0;
    g.save(); g.translate(zittern, 0);
    // Rauschen, bis das Bild steht
    const laut = t < z.eins - 1.1 ? 1 : 1 - seg(t, z.eins - 1.1, z.eins + .5);
    if (laut > 0) { g.font = '30px Rohr'; const n = 620 * laut; for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${C},${wild.von(.05, .34)})`; g.fillText(RAUSCH[wild.ganz(RAUSCH.length)], 50 + wild.ganz(63) * 15.6, 640 + wild.ganz(33) * 26); } }
    const k = lerp(1, Math.min(1, 620 / h), schluss), my = lerp(cy, 640, schluss);
    g.save(); g.translate(cx, my); g.scale(k, k); g.translate(-cx, -cy);
    const wird = seg(t, fest, fest + .7);
    if (t > z.eins - 1.2 && wird < 1) {
      if (t < z.eins + .9) { g.font = '19px Rohr'; for (const q of zellen) { const p = seg(t, q.ab, q.ab + .32); if (p <= 0) continue; g.fillStyle = p < 1 ? `rgba(255,255,255,${.4 + .6 * p})` : `rgba(${C},${.45 + .55 * q.l})`; g.fillText(p < 1 ? RAUSCH[(q.z + bildNr) % RAUSCH.length] : q.c, q.x, q.y); } }
      else { const welle = (t * 260) % (h + 500) - 200; g.save(); g.globalAlpha = 1 - wird * .9; g.drawImage(bild, cx - b / 2 - 10, cy - h / 2 - 14, b + 20, h + 20); g.beginPath(); g.rect(cx - b / 2 - 20, cy - h / 2 + welle, b + 40, 60); g.clip(); g.globalCompositeOperation = 'lighter'; g.drawImage(bild, cx - b / 2 - 10, cy - h / 2 - 14, b + 20, h + 20); g.restore(); }
    }
    g.restore();
    const foto = (dx) => { if (wird <= 0) return; g.save(); g.translate(cx + dx, my); g.scale(k, k); g.translate(-cx, -cy); g.beginPath(); for (let j = 0; j < 46; j++) if ((j * 17 % 46) / 46 < wird) g.rect(cx - b / 2 - 10, cy - h / 2 + j * h / 46, b + 20, h / 46 + 1); g.clip(); P.zeig(cx, cy, b); g.restore(); };
    foto(0);
    const raus = 1 - seg(t, z.ende - .2, z.ende);
    // Eingabezeilen
    const zl = F.zeilen(haken, 112, 850, tipp); let vor = 0; const ges = zl.join('').length, ph = seg(t, -.55, .85) * ges;
    zl.forEach((s, i) => { if (ph > vor) tippe(s, 66, 376 + i * 94, 112, (ph - vor) / s.length, { a: raus }); vor += s.length; });
    const fz = F.zeilen(fehler, 84, 830, tipp), fa = t >= z.lage && t < z.eins - .2;
    if (fa) { const an = Math.floor((t - z.lage) / F.schlag) % 2 === 0 || t > z.lage + F.schlag * 3, hh = fz.length * 82 + 60, y = 960 - hh / 2; g.fillStyle = an ? HELL : DUNKEL; g.fillRect(50, y, 872, hh); g.strokeStyle = HELL; g.lineWidth = 6; g.strokeRect(50, y, 872, hh); fz.forEach((s, i) => F.text(s, 80, y + 88 + i * 82, 84, { ...tipp, f: an ? DUNKEL : HELL })); }
    if (t >= z.zwei) cfg.fakten.slice(0, 3).forEach((s, i) => { const ab = z.zwei + .1 + i * .7, y = 1392 + i * 66, px = F.passend(`${s} `, 62, 700, tipp); tippe(`> ${s}`, 66, y, px, seg(t, ab, ab + .45), { a: raus }); if (t > ab + .5) F.text('[OK]', 912, y, 62, { ...tipp, an: 'r', a: raus }); });
    else if (t > z.eins + .6) { const s = `> ${cfg.wort.toUpperCase()} GEFUNDEN`; tippe(s, 66, 1420, F.passend(s, 84, 840, tipp), seg(t, z.eins + .6, z.eins + 1.4)); }
    if (t >= z.ende) F.tafel(t, { ab: z.ende + .1, x: 66, y: 1096, u: 1500, b: 840, name: { ...tipp, px: 66 }, preis: { ...tipp, px: 236 }, preisAb: .78, knopf: { s: 'Rohr', g: 400, px: 74, bg: HELL, f: DUNKEL, r: 0, h: 96 }, versand: { ...tipp, px: 52 }, auftritt: (p) => ({ a: p > .1 ? 1 : 0, dx: p < .4 ? 14 : 0 }) });
    g.restore();
    leuchte(.55);
    foto(zittern);                                                 // noch einmal darüber, sonst überstrahlt die Glut die echte Farbe
    g.drawImage(raster, 0, 0); g.fillStyle = `rgba(${C},.05)`; g.fillRect(0, (t * 330) % 2300 - 300, W, 260); g.drawImage(gehaeuse, 0, 0);
    F.kennung({ s: 'Rohr', g: 400, px: 44, h: 56, r: 0, luft: 18, hoch: .26, voll: [HELL, DUNKEL], leer: [DUNKEL, HELL, HELL], linie: 3, x: 62 });
  };
}
