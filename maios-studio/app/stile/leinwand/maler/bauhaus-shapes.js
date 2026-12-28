// Grundformen: Kreis, Dreieck und Rechteck tanzen erst als Muster, dann setzt sich daraus das Produkt zusammen. Jede Form deckt das Stück ab, zu dem sie am besten passt.

import { W, H, E, seg, clamp, lerp, TAU, gemalt, wuerfel } from '../film.js';
import { papier } from '../bild.js';
import { produkt } from '../produkt.js';

const FARBE = { schwarz: '#1A1A1A', blau: '#1F4FA8', rot: '#D6342A', gelb: '#F2B71B', hell: '#D9D2C0', weiss: '#FFFDF6' }, GRUND = '#F1EADB';
// Formen im Einheitsquadrat -.5 … .5
const FORM = {
  voll: (p) => p.rect(-.5, -.5, 1, 1), kreis: (p) => p.arc(0, 0, .5, 0, TAU),
  ...Object.fromEntries([0, 1, 2, 3].flatMap((d) => {
    const c = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]], [x, y] = c[d], a = d * Math.PI / 2;
    return [[`viertel${d}`, (p) => { p.moveTo(x, y); p.arc(x, y, 1, a, a + Math.PI / 2); p.closePath(); }], [`dreieck${d}`, (p) => { p.moveTo(...c[d]); p.lineTo(...c[(d + 1) % 4]); p.lineTo(...c[(d + 3) % 4]); p.closePath(); }], [`halb${d}`, (p) => { const m = [[0, -.5, 0], [.5, 0, 1], [0, .5, 2], [-.5, 0, 3]][d]; p.arc(m[0], m[1], .5, m[2] * Math.PI / 2, m[2] * Math.PI / 2 + Math.PI); p.closePath(); }]];
  }))
};
const PFAD = Object.fromEntries(Object.entries(FORM).map(([n, tu]) => { const p = new Path2D(); tu(p); return [n, p]; }));
const N = 10, MASKE = Object.fromEntries(Object.entries(PFAD).map(([n, p]) => { const q = document.createElement('canvas').getContext('2d'), m = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) m.push(q.isPointInPath(p, (x + .5) / N - .5, (y + .5) / N - .5)); return [n, m]; }));

export async function baue(F) {
  await F.schriften({ Bau: 'josefin-sans-600', Dick: 'archivo-black-400' });
  const { cfg, g, z } = F, P = await produkt(F), r = wuerfel(F.saat * 3 + cfg.id), blatt = papier(GRUND, { saat: 5, staerke: .4 });
  const b = P.passt(720, 850), h = b * P.v, cx = 491, cy = 905, zelle = clamp(Math.sqrt(b * h / 92), 40, 118), sp = Math.ceil(b / zelle), ze = Math.ceil(h / zelle), x0 = cx - sp * zelle / 2, y0 = cy - ze * zelle / 2, rx = (b - sp * zelle) / 2, ry = (h - ze * zelle) / 2;
  const teile = [], auf = z.eins + 1.35; // so lange bleibt das Bild aus Formen stehen
  for (let j = 0; j < ze; j++) for (let i = 0; i < sp; i++) {
    const da = [], f = [0, 0, 0]; let n = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = ((i + (x + .5) / N) * zelle + rx) / b, v = ((j + (y + .5) / N) * zelle + ry) / h, a = u > 0 && u < 1 && v > 0 && v < 1 ? P.wert(P.a, u, v) : 0;
      da.push(a > .5);
      if (a > .5) { const k = (Math.min(P.h - 1, v * P.h | 0) * P.b + Math.min(P.b - 1, u * P.b | 0)) * 4; f[0] += P.px[k]; f[1] += P.px[k + 1]; f[2] += P.px[k + 2]; n++; }
    }
    if (n < N * N * .12) continue;
    let form = 'voll', gut = 1e9;
    for (const [name, m] of Object.entries(MASKE)) { let k = name === 'voll' ? 0 : name === 'kreis' ? 5 : 1.5; for (let q = 0; q < m.length; q++) if (m[q] !== da[q]) k += da[q] ? 1 : 1.15; if (k < gut) { gut = k; form = name; } }
    const [R, G, B] = f.map((v) => v / n), l = (R * .3 + G * .59 + B * .11) / 255, max = Math.max(R, G, B), satt = max ? (max - Math.min(R, G, B)) / max : 0;
    let farbe = l < .2 ? 'schwarz' : l < .36 ? 'blau' : l > .86 ? 'weiss' : l > .62 ? 'hell' : 'gelb';
    if (satt > .38 && max > 90) farbe = R > G * 1.35 ? 'rot' : R > B * 1.3 ? 'gelb' : 'blau';
    if (r() < .13) farbe = r.aus(['rot', 'gelb', 'blau']);
    teile.push({ x: x0 + (i + .5) * zelle, y: y0 + (j + .5) * zelle, form, farbe, i, j });
  }
  // Muster am Anfang: dieselben Formen, nach Farbe geordnet in Ringen
  const reihe = [...teile].sort((a, c) => a.farbe.localeCompare(c.farbe) || a.form.localeCompare(c.form));
  let nr = 0;
  for (let ring = 0; nr < reihe.length; ring++) { const rad = 70 + ring * 92, n = Math.max(1, Math.floor(TAU * rad / 98)); for (let k = 0; k < n && nr < reihe.length; k++) { const q = reihe[nr++]; q.ring = ring; q.rad = rad; q.w = k / n * TAU + ring * .4; q.richt = ring % 2 ? 1 : -1; } }
  // Die Ringe fangen dort an, wo der Haken aufhört
  const D = { s: 'Dick', f: FARBE.schwarz, lauf: -.02 }, namen = cfg.hook.replace('|', ' ') === 'Kreis. Dreieck. Rechteck.', haken = namen ? null : F.satz(cfg.hook, 100, 726, 280, D);
  const oben = namen ? 400 : 356 + haken.px * (.64 + (haken.zl.length - 1) * 1.08) + 24, radius = Math.min(470, (1500 - oben) / 2);
  const ringe = Math.max(...teile.map((q) => q.ring)) + 1, weit = Math.min(1, radius / (70 + ringe * 92));
  teile.forEach((q) => { q.ab = z.bau + (q.j / ze * .55 + r() * .25) * (z.eins - z.bau) * .8; q.foto = auf + ((q.i + q.j) / (sp + ze)) * .9; q.dreh = r.aus([-1, 1]) * Math.PI * r.aus([1, 1.5, 2]); });
  F.klang(.02, 'plopp', .7); for (let t = F.schlag * 2; t < z.bau; t += F.schlag * 2) F.klang(t, 'pop', .4); for (let i = 0; i < 9; i++) F.klang(z.bau + .2 + i * (z.eins - z.bau) * .09, i % 2 ? 'klack' : 'tipp', .5);
  F.klang(auf, 'wisch', .5); F.klang(auf + .9, 'ting', .6); F.klang(z.ende, 'whoosh', .5);
  const male = (q, x, y, s, w, m = 1) => { g.save(); g.translate(x, y); g.rotate(w); g.scale(s * m, s * Math.abs(m)); g.fillStyle = FARBE[q.farbe]; g.fill(PFAD[q.form]); if (q.farbe === 'weiss') { g.lineWidth = .02; g.strokeStyle = '#C9BFA8'; g.stroke(PFAD[q.form]); } g.restore(); };

  return (t) => {
    g.drawImage(blatt, 0, 0);
    const schluss = E.beide(seg(t, z.ende - .15, z.ende + .5)), gross = Math.min(1, 700 / h, 760 / b), k = lerp(1 + .015 * Math.sin(t), gross, schluss), zy = lerp(cy, 660, schluss);
    // Große ruhige Formen im Hintergrund
    g.save(); g.globalAlpha = 1; const p1 = E.wucht(seg(t, z.eins + .3, z.eins + 1));
    if (p1 > 0) { g.fillStyle = '#E6DCC6'; g.beginPath(); g.arc(lerp(1200, 700, p1), lerp(700, 640, p1), 420, 0, TAU); g.fill(); g.fillStyle = FARBE.gelb; g.beginPath(); g.moveTo(W + 10, lerp(2000, 1380, p1)); g.lineTo(W + 10, H + 10); g.lineTo(520, H + 10); g.fill(); }
    g.restore();
    g.save(); g.translate(cx, zy); g.scale(k, k); g.translate(-cx, -cy);
    const takt = t / F.schlag, kranz = E.wucht(seg(t, auf + .4, auf + 1.2));
    // Ein Kranz aus denselben Formen dreht sich im Takt hinter dem Produkt weiter
    if (kranz > 0) for (let i = 0; i < 12; i++) { const w = i / 12 * TAU + (Math.floor(takt / 2) + E.wucht(clamp((takt % 2) * .8))) * TAU / 24, rad = 455 * kranz; male({ form: ['kreis', 'dreieck0', 'voll', 'halb1'][i % 4], farbe: ['blau', 'rot', 'gelb', 'schwarz'][i % 4] }, cx + Math.cos(w) * rad, cy + Math.sin(w) * rad, 58, w * 2, kranz); }
    for (const q of teile) {
      const p = E.beide(seg(t, q.ab, q.ab + .75)), foto = seg(t, q.foto, q.foto + .4);
      if (foto >= 1) continue;
      const w = q.w + q.richt * (Math.floor(takt / 2) + E.wucht(clamp((takt % 2) * .8))) * .22, auf = E.wucht(seg(t, -.5 + q.ring * .08, q.ring * .08 + .1)), rad = q.rad * weit * (1 + .05 * Math.sin(takt * Math.PI + q.ring)) * auf;
      male(q, lerp(cx + Math.cos(w) * rad, q.x, p) + Math.sin(p * Math.PI) * 60 * q.richt, lerp(oben + radius + Math.sin(w) * rad, q.y, p) - Math.sin(p * Math.PI) * 90, lerp(84 * weit, zelle + .8, p) * (foto > 0 ? 1 : 1), lerp(w + q.richt * Math.floor(takt / 2) * Math.PI / 2, 0, p), 1 - foto);
    }
    // Foto kachelweise, wo die Form weggeklappt ist
    if (t > auf) { g.save(); g.beginPath(); for (const q of teile) { const f = seg(t, q.foto + .1, q.foto + .4); if (f > 0) { const s = zelle * f + 1; g.rect(q.x - s / 2, q.y - s / 2, s, s); } } if (t < auf + 1.45) g.clip(); P.zeig(cx, cy, b); g.restore(); }
    g.restore();

    F.kennung({ s: 'Bau', g: 600, px: 30, hoch: .29, r: 0, voll: [FARBE.schwarz, GRUND], leer: [GRUND, FARBE.schwarz, FARBE.schwarz], wort: t < z.eins ? 'Drei Formen' : cfg.wort });
    const weg = 1 - seg(t, z.eins - .3, z.eins), raus = 1 - seg(t, z.ende - .25, z.ende);
    if (weg > 0) { // Die drei Formen nacheinander: entweder mit ihren Namen oder vor dem Haken
      const worte = [['Kreis.', 'kreis', 'blau'], ['Dreieck.', 'dreieck0', 'rot'], ['Rechteck.', 'voll', 'gelb']], n = clamp(Math.floor(t / (z.bau / 3)), 0, 2), px = 108;
      if (t < z.bau) { const [w, f, c] = worte[n], ab = n * z.bau / 3, p = E.feder(seg(t, ab - (n ? 0 : .5), ab + .45)); male({ form: f, farbe: c }, 112, 356, 92 * p, (1 - p) * 3); if (namen) F.text(w, 184, 356 + px * .34, px, D); else haken.zl.forEach((s, i) => F.text(s, 184, 356 + haken.px * (.34 + i * 1.08), haken.px, D)); } else F.text(cfg.frage, 58, 392, F.passend(cfg.frage, 104, 850, D), { ...D, a: weg * seg(t, z.bau, z.bau + .2) });
    }
    if (t >= z.eins && raus > 0) {
      const name = `${cfg.der} ${cfg.wort}.`; F.absatz(name, 58, 392, F.passend(name, 104, 850, D), 900, { ...D, p: seg(t, z.eins + .2, z.eins + .6), a: raus });
      cfg.fakten.slice(0, 3).forEach((s, i) => { const ab = z.zwei + .15 + i * .5, p = E.feder(seg(t, ab, ab + .5)); if (p <= 0) return; const y = 1392 + i * 62; g.globalAlpha = raus; male({ form: ['kreis', 'dreieck0', 'voll'][i], farbe: ['blau', 'rot', 'gelb'][i] }, 84, y - 14, 42 * p, 0); g.globalAlpha = 1; F.text(s, 126, y, F.passend(s, 48, 790, { s: 'Bau', g: 600 }), { s: 'Bau', g: 600, f: FARBE.schwarz, a: clamp(p) * raus }); });
    }
    if (t >= z.ende) F.tafel(t, { ab: z.ende + .1, x: 58, y: 1120, b: 850, name: { s: 'Bau', g: 600, px: 54, f: FARBE.schwarz }, preis: { s: 'Dick', g: 400, px: 160, f: FARBE.schwarz, lauf: -.03 }, knopf: { s: 'Bau', g: 600, bg: FARBE.rot, r: 0, px: 50 }, versand: { s: 'Bau', g: 600, f: FARBE.schwarz } });
  };
}
