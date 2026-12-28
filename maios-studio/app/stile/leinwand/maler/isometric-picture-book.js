// Wimmelhaus: drei aufgeschnittene Stockwerke voller Leute. Irgendwo steht das echte Produkt. Rotes Dreieck, Fahrt hinein, dann bestaunen es alle.

import { W, H, E, seg, clamp, lerp, TAU, wuerfel } from '../film.js';
import { Iso, ton } from '../iso.js';
import { produkt } from '../produkt.js';

const PAPIER = '#F3ECDB', GRUEN = '#2F6E5A', LILA = '#8A7FA6', OCKER = '#DDA63F', ORANGE = '#DB7A40', ROT = '#D8412F', TINTE = '#223A31', HOLZ = '#B98556', WEISS = '#FBF8F0';
const HAUT = ['#F0C39E', '#D99A6C', '#A86B43', '#F4D0B0', '#7E4C2E'], HAAR = ['#33241C', '#6B3F22', '#1F1B1E', '#C58A3E', '#8E8E92'];

export async function baue(F) {
  await F.schriften({ Buch: ['josefin-sans-600', '600'], Fett: ['/schriften/chivo-latin.woff2', '400 800'] });
  const { cfg, g, z } = F, P = await produkt(F), r = wuerfel(F.saat * 7 + cfg.id), I = new Iso(g), T = { s: 'Buch', g: 600 };
  const S = 43, HOCH = 2.3, STUFE = 372, OBEN = 598;
  // Möbel: jedes Stück kennt seine Tiefe (x + y in der Mitte) und malt sich selbst
  const moebel = [[], [], []], dazu = (e, x, y, tu) => moebel[e].push({ t: x + y, tu });
  const tisch = (x, y, b, t, h, f) => { for (const [a, c] of [[0, 0], [b - .12, 0], [0, t - .12], [b - .12, t - .12]]) I.klotz(x + a, y + c, 0, .12, .12, h, ton(f, .8)); I.klotz(x, y, h, b, t, .12, f); };
  const sofa = (x, y, f) => { I.schatten(x + .1, y + .1, 2.7, 1.1); I.klotz(x, y, 0, 2.6, .35, 1.05, f); I.klotz(x, y, 0, .35, 1.1, .72, f); I.klotz(x + .35, y + .35, 0, 1.9, .75, .45, ton(f, 1.12)); I.klotz(x + 2.25, y, 0, .35, 1.1, .72, f); };
  const bett = (x, y, f) => { I.schatten(x + .1, y + .1, 2.6, 1.7); I.klotz(x, y, 0, 2.5, 1.6, .42, HOLZ); I.klotz(x - .1, y, 0, .14, 1.6, 1.1, HOLZ); I.klotz(x + .06, y + .06, .42, 2.36, 1.48, .2, WEISS); I.klotz(x + .95, y + .06, .62, 1.47, 1.48, .07, f); I.klotz(x + .16, y + .4, .62, .5, .8, .15, '#FFFFFF'); };
  const regal = (x, y, b, h, f, saat) => { const q = wuerfel(saat); I.klotz(x, y, 0, b, .5, h, f); for (let e = .16; e < h - .3; e += .52) { I.links(x + .08, y + .5, e, b - .16, .42, ton(f, .62)); for (let k = x + .14; k < x + b - .24; k += .17) if (q() > .16) I.links(k, y + .5, e, .13, .22 + q() * .17, q.aus([ROT, OCKER, GRUEN, LILA, WEISS, ORANGE])); } };
  const pflanze = (x, y, h = 1.3) => { I.klotz(x, y, 0, .42, .42, .42, ORANGE); const [a, b] = I.p(x + .21, y + .21, .5); g.fillStyle = '#4C8F63'; for (let i = 0; i < 7; i++) { const w = -Math.PI / 2 + (i - 3) * .36; g.save(); g.translate(a, b); g.rotate(w); g.beginPath(); g.ellipse(h * .5 * I.s, 0, h * .5 * I.s, .13 * I.s, 0, 0, TAU); g.fill(); g.restore(); if (i === 3) g.fillStyle = '#5FA875'; } };
  const lampe = (x, y, h = 1.9) => { const [a, b] = I.p(x, y), k = I.s; g.fillStyle = 'rgba(30,40,60,.18)'; g.beginPath(); g.ellipse(a, b, .3 * k, .15 * k, 0, 0, TAU); g.fill(); g.fillStyle = TINTE; g.fillRect(a - .03 * k, b - h * k, .06 * k, h * k); g.fillStyle = OCKER; g.beginPath(); g.moveTo(a - .2 * k, b - (h + .3) * k); g.lineTo(a + .2 * k, b - (h + .3) * k); g.lineTo(a + .36 * k, b - (h - .16) * k); g.lineTo(a - .36 * k, b - (h - .16) * k); g.fill(); };
  const katze = (x, y, f, t) => { const [a, b] = I.p(x, y), k = I.s; g.fillStyle = f; g.beginPath(); g.ellipse(a, b - .17 * k, .3 * k, .17 * k, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(a + .26 * k, b - .34 * k, .15 * k, 0, TAU); g.fill(); for (const q of [-1, 1]) { g.beginPath(); g.moveTo(a + (.26 + q * .13) * k, b - .4 * k); g.lineTo(a + (.26 + q * .1) * k, b - .58 * k); g.lineTo(a + (.26 + q * .02) * k, b - .46 * k); g.fill(); } g.strokeStyle = f; g.lineWidth = .08 * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(a - .27 * k, b - .2 * k); g.quadraticCurveTo(a - .55 * k, b - .3 * k, a - (.45 + .08 * Math.sin(t * 3)) * k, b - .62 * k); g.stroke(); };
  // Oben: Schlafen und Baden
  dazu(2, 1.4, 1.4, () => bett(.8, .8, GRUEN)); dazu(2, 1.4, 3.8, () => bett(.8, 3.1, LILA)); dazu(2, 4.2, .3, () => regal(3.7, .05, 1.5, 1.9, HOLZ, 3)); dazu(2, 5.6, 1.2, () => I.klotz(5.55, 0, 0, .14, 3.4, 1.35, '#E4D8BF')); dazu(2, 7.4, 1, () => { I.klotz(6.3, .3, 0, 2.9, 1.35, .72, WEISS, { oben: '#FFFFFF' }); I.boden(6.5, .5, 2.5, .95, '#9CCBD6', .7); }); dazu(2, 9.3, 3, () => { I.klotz(9.2, 2.6, 0, .6, 1.1, .8, WEISS); I.rechts(9.2, 2.6, 1.2, 1.1, .8, '#BFDDE4'); }); dazu(2, 7.6, 7.4, () => { tisch(6.4, 6.9, 2.3, 1.1, .82, HOLZ); }); dazu(2, .6, 8.6, () => pflanze(.4, 8.4, 1.5)); dazu(2, 3.8, 8.4, () => lampe(3.8, 8.7));
  // Mitte: Wohnzimmer mit Tanzfläche
  dazu(1, 0, 0, () => { I.boden(2.4, 3.2, 5.2, 4.2, '#E7C9A6'); I.boden(2.7, 3.5, 4.6, 3.6, '#D98F62'); }); dazu(1, 2, 1, () => sofa(1, .7, GRUEN)); dazu(1, 5.6, .5, () => regal(4.5, .05, 2.2, 1.6, WEISS, 9)); dazu(1, 8.4, .8, () => { I.klotz(7.6, .1, 0, 2, .6, .55, HOLZ); I.klotz(7.7, .3, .62, 1.8, .1, 1, '#1F2A30'); I.links(7.78, .4, .7, 1.64, .84, '#6FB3C4'); }); dazu(1, 5.1, 5.6, () => { tisch(4.2, 4.8, 1.8, 1.2, .5, WEISS); }); dazu(1, .7, 4.9, () => pflanze(.3, 4.6, 1.5)); dazu(1, 9.1, 8.8, () => lampe(9.3, 8.9)); dazu(1, .8, 8.8, () => sofa(.4, 8.1, LILA));
  // Unten: Küche und großer Tisch
  dazu(0, 2.4, .5, () => { I.klotz(.3, .1, 0, 5.2, .9, .92, GRUEN, { oben: WEISS }); for (let i = 0; i < 6; i++) I.links(.4 + i * .86, 1, .1, .74, .72, ton(GRUEN, 1.12)); I.boden(3.5, .25, .9, .6, '#23303A', .93); I.klotz(.3, .05, 1.65, 2.6, .5, .66, WEISS); }); dazu(0, 6.5, .6, () => { I.klotz(5.8, .1, 0, 1.1, 1, 2.05, '#D9E2E2'); I.links(6.7, 1.1, .9, .07, .6, LILA); }); dazu(0, 5, 5.8, () => { I.schatten(2.4, 4.9, 5.4, 2); tisch(2.2, 4.7, 5.2, 1.7, .82, HOLZ); for (const [a, b, f] of [[2.8, 5.1, WEISS], [3.5, 5.9, WEISS], [6.8, 5.8, WEISS], [6.2, 5, ORANGE]]) { const [m, n] = I.p(a, b, .95); g.fillStyle = f; g.beginPath(); g.ellipse(m, n, .2 * I.s, .11 * I.s, 0, 0, TAU); g.fill(); } }); dazu(0, 9, 1.6, () => regal(8, .05, 1.8, 2.1, ORANGE, 5)); dazu(0, 9.2, 6, () => pflanze(9.3, 5.2, 1.7)); dazu(0, .8, 8.6, () => { I.paket(.5, 8.2, 0, .9); I.paket(1.4, 8.7, 0, .6); I.paket(.62, 8.3, .68, .55); });
  // Verstecke: Stockwerk, Platz, Höhe. Davor steht nie jemand.
  const VERSTECK = [[2, 7.5, 7.4, .94], [2, 7.2, 4.4, 0], [1, 5.1, 5.4, .62], [1, 5.6, .35, 1.6], [0, 4.7, 5.5, .94], [0, 1.6, .55, .92], [1, 7.6, 7.6, 0], [2, 4.9, 5.9, 0]], ort = VERSTECK[(F.saat * 5 + cfg.id) % VERSTECK.length];
  const leute = [], KL = [LILA, '#D9C79A', GRUEN, ORANGE, ROT, '#6E8FA6', OCKER, WEISS], steh = (e, x, y, o = {}) => { if (e === ort[0] && x + y > ort[1] + ort[2] - .6 && Math.abs((x - y) - (ort[1] - ort[2])) < 2.1 && x + y < ort[1] + ort[2] + 6) return; leute.push({ e, x, y, hemd: r.aus(KL), hose: r.aus([TINTE, '#3A3F57', '#7A5C46', '#51606B']), haut: r.aus(HAUT), haar: r.aus(HAAR), h: r.von(1.28, 1.52), p: r(), ...o }); };
  for (const [x, y, o] of [[4.4, 2.2], [3.6, 4.7, { geht: 1.8 }], [2.2, 6.4], [5.2, 8.4, { geht: 2.4 }], [8, 2.6, { arm: 1 }], [9, 5.2], [6.3, 5.6], [8.6, 8.9], [1.6, 7.6], [7.4, 1, { bad: 1 }]]) steh(2, x, y, o);
  for (const [x, y, o] of [[3.2, 4.1, { tanz: 1 }], [6.4, 4.2, { tanz: 1 }], [3, 6.4, { tanz: 1 }], [6.6, 6.6, { tanz: 1 }], [2, 1.5, { sitzt: 1, z: .45 }], [3, 1.5, { sitzt: 1, z: .45 }], [8.4, 2.2], [9.2, 3.4], [1.4, 3.2, { geht: 1.2 }], [8.6, 6.2, { geht: -1.6 }], [4.4, 8.6, { tanz: 1 }], [1.8, 6.6], [6.2, 8.9]]) steh(1, x, y, o);
  for (const [x, y, o] of [[2.6, 4.4, { arm: .3 }], [3.9, 4.4], [5.2, 4.4, { arm: .4 }], [6.6, 4.4], [2.9, 6.9], [4.3, 6.9], [5.7, 6.9], [7, 6.9], [1.8, 1.7], [4, 1.8, { arm: .5 }], [7.6, 2.2, { geht: 1.4 }], [8.8, 7.8], [2.6, 8.8, { arm: 1 }], [5.2, 9, { geht: 1.8 }], [8, 9.2]]) steh(0, x, y, o);
  const mensch = (m, t) => { const u = m.geht ? t * 1.5 + m.p : 0, weg = m.geht ? m.geht * (.5 - .5 * Math.cos((t * .5 + m.p * 6))) : 0, hop = m.tanz ? Math.abs(Math.sin(t / F.schlag * Math.PI + m.p * .6)) : 0; if (m.bad) { const [a, b] = I.p(m.x, m.y, .74), k = I.s; g.fillStyle = m.haut; g.beginPath(); g.arc(a, b - .2 * k, .17 * k, 0, TAU); g.fill(); g.fillStyle = m.haar; g.beginPath(); g.arc(a, b - .23 * k, .175 * k, Math.PI, TAU); g.fill(); return; } I.leute(m.x + weg, m.y, (m.z || 0) + hop * .16, { ...m, arm: m.tanz ? hop : (m.arm || 0) * (.7 + .3 * Math.sin(t * 2.4 + m.p * 9)), u, sitzt: !!m.sitzt }); };

  const pb = P.passt(1.95 * S, 1.75 * S), haus = (e) => ({ x: 491, y: OBEN + (2 - e) * STUFE }), mitteVon = () => { const q = haus(ort[0]); I.s = S; I.x = q.x; I.y = q.y; const [a, b] = I.p(ort[1], ort[2], ort[3]); return [a, b - pb * P.v / 2]; }, [zx, zy] = mitteVon();
  const hook = F.satz(cfg.hook, 104, 850, 230, T), da = z.eins - .15, buehne = z.eins + .75, gross = P.passt(560, 560), gh = gross * P.v, zwei = (F.zeilen(cfg.ende.name, 62, 850, T).length - 1) * 66;
  F.klang(0, 'papier', .6); for (let i = 0; i < 3; i++) F.klang(z.lage + .9 + i * (da - z.lage - 1) / 3, 'tick', .9); F.klang(da, 'plopp', 1); F.klang(da + .3, 'whoosh', .8); F.klang(buehne, 'glanz', .7); cfg.fakten.slice(0, 3).forEach((_, i) => F.klang(z.zwei + .15 + i * .5, 'pop', .6)); F.klang(z.ende + .4, 'stempel', .5);
  const publikum = Array.from({ length: 15 }, (_, i) => { const w = -.35 + i / 14 * (Math.PI + .7), q = 4 + (i % 2) * .8; return { w, q, hemd: KL[(i * 3) % KL.length], hose: TINTE, haut: HAUT[i % 5], haar: HAAR[(i * 2) % 5], h: 1.5 + (i % 3) * .1, p: i * .37 }; });

  return (t) => {
    g.fillStyle = PAPIER; g.fillRect(0, 0, W, H);
    if (t < buehne) {
      const fahrt = E.beide(seg(t, da + .25, buehne)), k = lerp(1, 6.2, fahrt), dunkel = seg(t, da, da + .25);
      g.save(); g.translate(lerp(491, zx, fahrt) , lerp(960, zy, fahrt)); g.translate(491 - lerp(491, zx, fahrt) + 0, lerp(960, 860, fahrt) - lerp(960, zy, fahrt)); g.scale(k, k); g.translate(-lerp(491, zx, fahrt), -lerp(960, zy, fahrt)); I.s = S;
      for (let e = 0; e < 3; e++) {
        const q = haus(e); I.x = q.x; I.y = q.y;
        I.klotz(0, 0, -.34, 10, 10, .34, '#E9DEC6', { oben: ['#EFE3CB', '#F1E6D2', '#EDE5D6'][e], links: '#CDBE9F', rechts: '#BBAB8B' }); for (let i = 1; i < 10; i++) { I.boden(i, 0, .03, 10, 'rgba(120,95,60,.13)'); }
        I.links(0, 0, 0, 10, HOCH, ['#F6EEDC', '#DCE7DD', '#E8E2EE'][e]); I.rechts(0, 0, 0, 10, HOCH, ['#E8DCC2', '#C6D6CB', '#D3CBDF'][e]); I.klotz(-.16, -.16, HOCH, 10.16, .16, .1, WEISS); I.klotz(-.16, 0, HOCH, .16, 10, .1, WEISS);
        for (const f of [[2.7, 5.4], [6.1, 8.6]]) if (e !== 0) I.rechts(0, f[0], .75, 1.5, 1.1, '#BFE0E6'); if (e === 0) { I.rechts(0, 6.4, 0, 1.3, 1.9, GRUEN); I.rechts(0, 2.6, .8, 1.6, 1, '#BFE0E6'); }
        const alle = [...moebel[e].map((m) => [m.t, m.tu]), ...leute.filter((m) => m.e === e).map((m) => [m.x + m.y + (m.sitzt ? .7 : 0), () => mensch(m, t)])];
        if (e === 1) alle.push([13, () => katze(4.2, 8.9, ORANGE, t)]); if (e === 2) alle.push([9, () => katze(3.6, 5.6, TINTE, t + 2)]);
        if (e === ort[0]) alle.push([ort[1] + ort[2] + (ort[3] > .3 ? 1.2 : .1), () => { const [a, b] = I.p(ort[1], ort[2], ort[3]); g.fillStyle = 'rgba(30,40,60,.2)'; g.beginPath(); g.ellipse(a, b, pb * .42, pb * .14, 0, 0, TAU); g.fill(); if (dunkel <= 0) P.zeig(a, b - pb * P.v / 2 + 2, pb); }]);
        alle.sort((a, b) => a[0] - b[0]).forEach(([, tu]) => tu());
      }
      if (dunkel > 0) { g.fillStyle = `rgba(243,236,219,${.72 * dunkel})`; g.fillRect(-W, -H, W * 3, H * 3); P.zeig(zx, zy + 2, pb * (1 + .12 * Math.sin(seg(t, da, da + .3) * Math.PI))); const h = 34 + 7 * Math.sin(t * 9), y0 = zy - pb * P.v / 2 - 12 - Math.abs(Math.sin(t * 6)) * 10 - (1 - E.aufprall(seg(t, da, da + .3))) * 160; g.fillStyle = ROT; g.beginPath(); g.moveTo(zx, y0); g.lineTo(zx - 22, y0 - h); g.lineTo(zx + 22, y0 - h); g.closePath(); g.fill(); }
      g.restore();
      const a = 1 - seg(t, da + .1, da + .35); if (a > 0) { hook.zl.forEach((s, i) => F.text(s, 58, 296 + hook.px * .8 + i * hook.px * 1.06, hook.px, { ...T, f: TINTE, a })); const u = seg(t, z.lage + .6, da), q = E.feder(seg(t, z.lage + .2, z.lage + .6)) * a; if (q > 0 && u < 1) { const n = 3 - Math.min(2, Math.floor(u * 3)); g.save(); g.translate(826, 590); g.scale(q, q); g.fillStyle = WEISS; g.beginPath(); g.arc(0, 0, 74, 0, TAU); g.fill(); g.fillStyle = OCKER; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 74, -Math.PI / 2, -Math.PI / 2 + (1 - u) * TAU); g.fill(); g.fillStyle = WEISS; g.beginPath(); g.arc(0, 0, 54, 0, TAU); g.fill(); F.text(String(n), 0, 30, 84, { s: 'Fett', g: 800, an: 'm', f: TINTE }); g.restore(); } }
    }
    const auf = E.beide(seg(t, buehne - .12, buehne + .35));
    if (auf > 0) {
      const schluss = E.beide(seg(t, z.ende - .1, z.ende + .5)), raus = 1 - seg(t, z.ende - .2, z.ende), my = lerp(1190, 930 - zwei, schluss);
      g.save(); g.beginPath(); g.arc(491, 860, 20 + 1300 * auf, 0, TAU); g.clip(); g.fillStyle = PAPIER; g.fillRect(0, 0, W, H); I.s = 74; I.x = 491; I.y = my; for (let x = -8; x < 8; x++) for (let y = -8; y < 8; y++) if ((x + y) % 2 === 0) I.boden(x, y, 1, 1, '#EADFC7');
      const vorn = (hinten) => publikum.forEach((m) => { const x = Math.cos(m.w - Math.PI / 4) * m.q, y = Math.sin(m.w - Math.PI / 4) * m.q; if ((x + y < 0) !== hinten) return; const hop = Math.abs(Math.sin(t / F.schlag * Math.PI + m.p)); g.save(); g.globalAlpha = 1 - schluss; I.leute(x, y, .14 * hop, { ...m, arm: .35 + .65 * hop }); g.restore(); });
      vorn(true); I.klotz(-1.7, -1.7, 0, 3.4, 3.4, .5, GRUEN); I.klotz(-1.3, -1.3, .5, 2.6, 2.6, .5, ton(GRUEN, 1.15)); const ky = my - 1 * I.s, k = lerp(1, Math.min(1, (520 - zwei) / gh), schluss) * lerp(.6, 1, E.feder(seg(t, buehne - .1, buehne + .5))); g.fillStyle = 'rgba(16,40,32,.32)'; g.beginPath(); g.ellipse(491, ky + 4, Math.min(170, gross * k * .42), 30, 0, 0, TAU); g.fill(); P.zeig(491, ky - gh * k / 2 + 14 - 5 * (1 + Math.sin(t * 2.2)), gross * k); vorn(false);
      const n = `${cfg.der} ${cfg.wort}`; F.text(n, 58, 384, F.passend(n, 100, 850, T), { ...T, f: TINTE, a: raus * seg(t, buehne + .1, buehne + .35) });
      cfg.fakten.slice(0, 3).forEach((s, i) => { const p = E.feder(seg(t, z.zwei + .15 + i * .5, z.zwei + .6 + i * .5)) * raus; if (p <= 0) return; const px = F.passend(s, 48, 420, T), b = F.breite(s, px, T) + 48, x = [58, 906 - b, 58][i], y = [470, 560, 1424][i]; g.save(); g.translate(x + b / 2, y + 40); g.scale(p, p); g.fillStyle = [ROT, LILA, GRUEN][i]; g.fillRect(-b / 2, -40, b, 80); F.text(s, 0, px * .3, px, { ...T, an: 'm', f: '#fff' }); g.restore(); });
      if (schluss > 0) { g.fillStyle = PAPIER; g.globalAlpha = schluss; g.fillRect(0, 1062 - zwei, W, H); g.globalAlpha = 1; }
      g.restore();
      if (t >= z.ende) F.tafel(t, { ab: z.ende + .2, x: 58, y: 1160, u: 1510, b: 850, name: { ...T, px: 62, f: TINTE }, preis: { s: 'Fett', g: 800, px: 172, f: ROT }, knopf: { ...T, px: 52, bg: GRUEN, f: '#fff', r: 0 }, versand: { ...T, px: 42, f: TINTE } });
    }
    F.kennung({ ...T, px: 31, r: 0, hoch: .3, voll: [TINTE, WEISS], leer: [WEISS, TINTE, TINTE], linie: 3 });
  };
}
