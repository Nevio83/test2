// Weg des Pakets: eine kleine Welt von schräg oben, vom Lager in Deutschland über Land bis vor die Tür. Dort geht das Paket auf.

import { W, H, E, seg, clamp, lerp, TAU, wuerfel } from '../film.js';
import { Iso } from '../iso.js';
import { produkt } from '../produkt.js';

const WIESE = '#A9CC8E', STRASSE = '#6E7682', INK = '#22304A', ROT = '#D9512C', CREME = '#F7F1E3';

export async function baue(F) {
  await F.schriften({ Klar: ['fredoka-600', '600'] });
  const { cfg, g, z } = F, P = await produkt(F), r = wuerfel(F.saat + 21), T = { s: 'Klar', g: 600 }, I = new Iso(g);
  // Welt entlang x: Lager (0–12), Land (12–60), Ort (60–86), Haustür bei HAUS
  const HAUS = 78, dinge = [], dazu = (x, y, tu) => dinge.push({ t: x + y, x, y, tu });
  const daecher = ['#C4553B', '#A8463A', '#5A6E86', '#D07A45'], waende = ['#F3E4C8', '#EFD0B0', '#DDE4E6', '#F6EFE0', '#E8C6A8'];
  dazu(0, -9, () => { I.schatten(.4, -8.4, 9.6, 6.6); I.klotz(0, -9, 0, 9, 6, 3.4, '#E9E4D8', { oben: '#C9CED4' }); for (let i = 0; i < 3; i++) { I.links(.9 + i * 2.7, -3, 0, 2, 2.1, '#8D97A4'); for (let k = 0; k < 4; k++) I.links(.9 + i * 2.7, -3, .4 + k * .45, 2, .06, '#7A8491'); } I.links(0, -3, 2.6, 9, .5, ROT); for (let i = 0; i < 4; i++) I.klotz(1 + i * 2.1, -7.6 + (i % 2) * 1.8, 3.4, .9, .9, .4, '#B3BAC2'); });
  dazu(10, -7, () => { for (const [a, b, c] of [[0, 0, 0], [0, .9, 0], [.9, .4, 0], [.2, .4, .62], [0, 1.9, 0]]) I.paket(10.2 + a, -6.4 + b, c, .82); });
  for (let x = 13; x < 118; x += 1.6) { const ort = x > 58 && x < 98; for (const y of [r.von(-15, -4), r.von(-9, -3.6), r.von(4.5, 12), r.von(6, 17)]) if (!(ort && y > -11 && y < 13) && !(x > 36 && x < 44)) { const h = r.von(1.2, 2.5), n = r() < .5, f = n ? '#3F8468' : r.aus(['#5BA36A', '#7DB35C', '#4C9462']); dazu(x + r(), y, () => I.baum(x, y, h, f, n)); } }
  for (let i = 0; i < 9; i++) { const x = 60 + i * 4.2; for (const [y, s] of [[-7.4, 1], [6.2, 2], [11.5, 3]]) { if (Math.abs(x - HAUS) < 2.6 && s === 1) continue; const b = r.von(2.6, 3.4), h = r.von(2.2, 4.2), w = r.aus(waende), d = r.aus(daecher), q = r.ganz(99); dazu(x, y, () => I.haus(x, y, b, 2.8, h, w, d, { etagen: h > 3 ? 3 : 2, n: 2, saat: q })); } }
  dazu(HAUS - 1.4, -8, () => { I.haus(HAUS - 1.4, -8, 4, 3.4, 3.2, '#F7E7CB', ROT, { n: 2, saat: 5, tuer: '#2F6E68' }); I.boden(HAUS + .1, -4.6, 1, 1.3, '#D9CDB6', .02); });
  for (const [x, y, l] of [[24, 9, 5], [50, -10, 4], [30, -11, 4]]) dazu(x, y, () => { for (let i = 0; i < l; i++) I.boden(x + i, y, .55, 5, i % 2 ? '#E3C766' : '#D7B751', .01); });
  dinge.sort((a, b) => a.t - b.t);
  const los = z.lage, da = z.eins - .5, fahrt = (t) => 9.6 + (HAUS - 11.4) * E.beide(seg(t, los, da));
  const hook = F.satz(cfg.hook, 116, 850, 300, T), pb = P.passt(560, 560), ph = pb * P.v;
  F.klang(0, 'karton', .7); F.klang(.5, 'pop', .5); F.klang(1.1, 'pop', .5); F.klang(los, 'stellen', .6); F.klang(los + .1, 'surren', .5); F.klang((los + da) / 2, 'whoosh', .5); F.klang(da, 'stellen', .7); F.klang(z.eins, 'gloeckchen', .9); F.klang(z.eins + .55, 'karton', .9); F.klang(z.eins + .8, 'glanz', .6); cfg.fakten.slice(0, 3).forEach((_, i) => F.klang(z.zwei + .2 + i * .5, 'plopp', .7)); F.klang(z.ende + .5, 'pop', .6);
  const schild = (s, x, y, p, o = {}) => { if (p <= 0) return; const px = o.px || 46, b = F.breite(s, px, T) + 56, h = px * 1.7; g.save(); g.translate(x, y); g.scale(p, p); g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -56); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fill(); g.fillStyle = o.f || '#fff'; const l = clamp(-b / 2 + x, 44, 922 - b) - x; g.beginPath(); g.roundRect(l, -56 - h, b, h, 14); g.fill(); F.text(s, l + 28, -56 - h / 2 + px * .35, px, { ...T, f: o.t || INK }); g.restore(); };

  return (t) => {
    const fx = fahrt(t), halt = E.beide(seg(t, da, z.eins + .2)), schluss = E.beide(seg(t, z.ende - .1, z.ende + .5)), s = lerp(lerp(74, 52, E.beide(seg(t, los - .2, los + .8))), 84, halt), blick = lerp(fx + 1.2, HAUS + .6, halt), by = lerp(lerp(-1.9, 0, seg(t, los - .2, los + .8)), -3.6, halt);
    g.fillStyle = WIESE; g.fillRect(0, 0, W, H); I.s = s; I.x = 491 - (blick - by) * Math.cos(Math.PI / 6) * s; I.y = lerp(1010, 1150, halt) - (blick + by) * .5 * s;
    I.boden(-14, -22, 150, 7, '#9BC082'); I.boden(37, -30, 5.4, 60, '#7CC0D8'); I.boden(37, -30, .4, 60, '#DCEBD0'); I.boden(42, -30, .4, 60, '#DCEBD0'); for (let i = 0; i < 16; i++) { const y = -26 + i * 3.4 + (t * .9) % 3.4; I.boden(38.2 + (i % 3) * 1.1, y, .16, 1.3, 'rgba(255,255,255,.65)'); }
    I.boden(-14, -10, 26, 13, '#C9CDD2'); I.boden(58, -12, 42, 26, '#B9D39C'); I.boden(-14, -.4, 150, 3, STRASSE); I.boden(-14, -.6, 150, .22, CREME); I.boden(-14, 2.58, 150, .22, CREME); for (let i = 0; i < 74; i++) I.boden(-12 + i * 2, 1.06, 1, .12, CREME, .01);
    I.klotz(36.6, -.7, 0, 6.2, .22, .55, '#D8D2C4'); let gefahren = false; const wagen = () => { gefahren = true; I.wagen(fx, 1.35 + (t > los && t < da ? .02 * Math.sin(t * 50) : 0)); if (t < los) for (let i = 0; i < 3; i++) { const p = seg(t, .2 + i * .6, .75 + i * .6); if (p > 0 && p < 1) I.paket(lerp(9.6, fx + .5, p), lerp(-3.2, 1.6, p), Math.sin(p * Math.PI) * 1.7 + p * .7, .7); } };
    for (const d of dinge) { const [px, py] = I.p(d.x, d.y); if (px < -500 || px > W + 500 || py < -300 || py > H + 500) { if (!gefahren && d.t > fx + 3) wagen(); continue; } if (!gefahren && d.t > fx + 3) wagen(); d.tu(); } if (!gefahren) wagen(); I.klotz(36.6, 2.75, 0, 6.2, .22, .55, '#D8D2C4');
    if (t < los) I.leute(9, -1.7, 0, { h: 1.5, arm: .6, u: t, hemd: ROT });
    const raus = 1 - seg(t, z.ende - .2, z.ende);
    // Strecke als gestrichelte Linie
    if (t > los && t < z.eins) { g.save(); g.setLineDash([.5 * s, .42 * s]); g.lineDashOffset = -t * 40; g.strokeStyle = ROT; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(...I.p(8, 3.4)); g.lineTo(...I.p(fx, 3.4)); g.stroke(); g.restore(); }
    const [lx, ly] = I.p(4.5, -3, 3.6); if (t < los + 1) schild('Lager in Deutschland', lx, ly - 10, E.feder(seg(t, .15, .6)) * (1 - seg(t, los + .5, los + .9)), { f: ROT, t: '#fff' });
    const [wx, wy] = I.p(fx + 1, 1.6, 1.8); schild(cfg.lieferzeit, wx, wy, E.feder(seg(t, los + .5, los + 1)) * (1 - seg(t, da - .1, da + .2)), { px: 50 });
    // Vor der Tür: Paket fällt, geht auf, Produkt kommt heraus
    if (t > z.eins - .3) {
      const [tx, ty] = I.p(HAUS + .3, -3.9), auf = E.wucht(seg(t, z.eins + .5, z.eins + 1)), fall = seg(t, z.eins - .3, z.eins); if (auf < 1) { I.leute(HAUS + 2, -3.6, 0, { h: 1.5, arm: .9, hemd: '#2F6E68', u: t }); I.paket(HAUS - .1, -4.3, (1 - E.aufprall(fall)) * 5, 1.1); }
      if (auf > 0) {
        const mx = lerp(tx, 491, auf), my = lerp(lerp(ty, 830, auf), 640, schluss), k = lerp(1, Math.min(1.1, 620 / ph), schluss); g.save(); g.globalAlpha = auf; g.fillStyle = CREME; g.fillRect(0, 0, W, H); g.restore();
        g.fillStyle = '#F2C14E'; g.beginPath(); g.arc(mx, my, lerp(30, lerp(384, 360, schluss), auf), 0, TAU); g.fill(); for (let i = 0; i < 14; i++) { const w = i / 14 * TAU + t * .15, q = auf * (440 + 14 * Math.sin(t * 3 + i)); g.fillStyle = [ROT, '#2F6E68', '#7CC0D8'][i % 3]; g.save(); g.translate(mx + Math.cos(w) * q, my + Math.sin(w) * q); g.rotate(w); g.fillRect(-13, -13, 26, 26); g.restore(); }
        I.s = 118; I.x = mx; I.y = my + 440 - 130 * auf; const zu = 1 - schluss; if (zu > .02) { g.save(); g.globalAlpha = zu; I.klotz(-1.5, -1.5, -1.3, 3, 3, 1.4, '#C99663', { oben: '#8E6238' }); I.vieleck([[-1.5, -1.5, .1], [1.5, -1.5, .1], [1.8, -2.4, .7], [-1.2, -2.4, .7]], '#DDB183'); I.vieleck([[-1.5, -1.5, .1], [-1.5, 1.5, .1], [-2.4, 1.8, .7], [-2.4, -1.2, .7]], '#D2A373'); g.restore(); }
        g.save(); g.translate(mx, my + (1 - auf) * 200 + 6 * Math.sin(t * 2)); g.scale(auf * k, auf * k); P.zeig(0, 0, pb); g.restore();
        if (zu > .02) { g.save(); g.globalAlpha = zu; I.vieleck([[-1.5, 1.5, .1], [1.5, 1.5, .1], [1.5, 1.5, -1.3], [-1.5, 1.5, -1.3]], '#C99663'); I.vieleck([[1.5, -1.5, .1], [1.5, 1.5, .1], [1.5, 1.5, -1.3], [1.5, -1.5, -1.3]], '#A87A4C'); I.vieleck([[-1.5, 1.5, .1], [1.5, 1.5, .1], [1.2, 2.4, -.25], [-1.8, 2.4, -.25]], '#E6BE91'); I.vieleck([[1.5, -1.5, .1], [1.5, 1.5, .1], [2.4, 1.2, -.25], [2.4, -1.8, -.25]], '#B98A5A'); g.restore(); }
        const n = `${cfg.der} ${cfg.wort}`, q = F.passend(n, 104, 850, T); F.text(n, 56, 378, q, { ...T, f: INK, a: raus * seg(t, z.eins + .8, z.eins + 1.1) });
        cfg.fakten.slice(0, 3).forEach((k2, i) => { const ab = z.zwei + .2 + i * .5, p = E.feder(seg(t, ab, ab + .45)) * raus; if (p <= 0) return; const px = F.passend(k2, 50, 560, T), b = F.breite(k2, px, T) + 60, x = [56, 906 - b, 90][i], y = [470, 1080, 1420][i]; g.save(); g.translate(x + b / 2, y + 42); g.scale(p, p); g.fillStyle = [ROT, '#2F6E68', INK][i]; g.beginPath(); g.roundRect(-b / 2, -42, b, 84, 42); g.fill(); F.text(k2, 0, px * .35, px, { ...T, an: 'm', f: '#fff' }); g.restore(); });
      }
    }
    if (t < los + .3) { const a = 1 - seg(t, los - .1, los + .3); g.save(); g.globalAlpha = a; g.fillStyle = CREME; g.beginPath(); g.roundRect(36, 284, 880, hook.zl.length * hook.px * 1.05 + 56, 26); g.fill(); g.restore(); hook.zl.forEach((k, i) => F.text(k, 74, 310 + hook.px * .84 + i * hook.px * 1.05, hook.px, { ...T, f: INK, a })); }
    if (t >= z.ende) F.tafel(t, { ab: z.ende + .2, an: 'm', x: 484, y: 1126, u: 1510, b: 840, name: { ...T, px: 58, f: INK }, preis: { ...T, px: 176, f: ROT }, knopf: { ...T, px: 50, bg: INK, f: '#fff', r: 52 }, versand: { ...T, px: 40, f: INK } });
    F.kennung({ ...T, px: 30, r: 29, voll: [INK, '#fff'], leer: ['#fff', INK, INK] });
  };
}
