// Strichmännchen: zwei Leute, dieselbe Lage. Der Schwarze hat nicht vorgesorgt, der Rote schon. Dünne Linien, viel Weiß, trockener Humor.

import { W, H, E, seg, clamp, lerp, TAU, wuerfel } from '../film.js';
import { strichmann, HALTUNG } from '../figur.js';
import { papier } from '../bild.js';
import { produkt } from '../produkt.js';

const WEISS = '#F7F4EC', TINTE = '#1C1D20', ROT = '#E0432D', GRAU = '#A9A59B';

export async function baue(F) {
  await F.schriften({ Hand: ['gochi-hand-400', '400'] });
  const { cfg, g, z } = F, P = await produkt(F), T = { s: 'Hand', g: 400 }, blatt = papier(WEISS, { saat: 3, staerke: .25 }), r = wuerfel(F.saat + cfg.id);
  const flocken = Array.from({ length: 46 }, () => [r.von(-480, 480), r(), r.von(5, 11), r() * 6]);
  const pfad = (d, f, lw = 6, voll) => { const p = new Path2D(d); g.lineJoin = g.lineCap = 'round'; if (voll) { g.fillStyle = voll; g.fill(p); } g.strokeStyle = f; g.lineWidth = lw; g.stroke(p); };
  const bei = (x, y, s, tu, dreh = 0) => { g.save(); g.translate(x, y); g.rotate(dreh); g.scale(s, Math.abs(s)); tu(); g.restore(); };
  const gesicht = (art, f) => (q, k) => { q.fillStyle = q.strokeStyle = f; q.lineWidth = 4; for (const s of [-.05, .55]) { q.beginPath(); q.arc(s * k, -.1 * k, 3.6, 0, TAU); q.fill(); } q.beginPath(); if (art === 'froh') q.arc(.25 * k, .12 * k, .42 * k, .25, Math.PI - .25); else if (art === 'sauer') q.arc(.25 * k, .72 * k, .36 * k, Math.PI + .4, -.4); else { q.moveTo(-.05 * k, .4 * k); q.lineTo(.55 * k, .4 * k); } q.stroke(); };
  const mann = (x, y, haltung, f, o = {}) => strichmann(g, x, y, o.gross || 330, haltung, { farbe: f, lw: 6, gesicht: gesicht(o.art || 'froh', f), ...o });

  // Auto, Fahrt nach links, 600 breit, Boden bei 0
  const auto = (f, o = {}) => bei(0, 0, -1.36, () => {
    if (o.schatten !== false) pfad('M-250 3H250', GRAU, 3); const w = o.fahrt || 0;
    pfad('M-220 -46V-95Q-215 -112 -190 -116L-120 -126L-62 -190Q-55 -198 -42 -198H70Q84 -198 92 -188L140 -128L205 -116Q222 -112 222 -92V-46Z', f, 4.6, WEISS);
    pfad('M-100 -128L-50 -182H14V-128ZM30 -128V-182H74L118 -128Z', f, 3.6, o.innen ? null : '#EDEAE0'); pfad('M22 -120V-60M36 -108H54M200 -96H218M-218 -96H-206', f, 3.6);
    for (const x of [-135, 135]) { g.fillStyle = WEISS; g.beginPath(); g.arc(x, -40, 40, 0, TAU); g.fill(); g.strokeStyle = f; g.lineWidth = 4.6; g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(x, -40, 15, 0, TAU); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + w; g.moveTo(x + 15 * Math.cos(a), -40 + 15 * Math.sin(a)); g.lineTo(x + 31 * Math.cos(a), -40 + 31 * Math.sin(a)); } g.stroke(); }
    if (o.eis > 0) { g.save(); g.beginPath(); g.moveTo(30, -128); g.lineTo(30, -182); g.lineTo(76, -194); g.lineTo(96, -190); g.lineTo(150, -126); g.closePath(); g.fillStyle = 'rgba(160,200,224,.55)'; g.globalAlpha = o.eis; g.fill(); g.clip(); g.strokeStyle = '#5E9AB8'; g.lineWidth = 2.6; for (let i = 0; i < 26; i++) { const x = 28 + (i * 37) % 124, y = -192 + (i * 53) % 66; g.beginPath(); for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3 + i; g.moveTo(x - 7 * Math.cos(a), y - 7 * Math.sin(a)); g.lineTo(x + 7 * Math.cos(a), y + 7 * Math.sin(a)); } g.stroke(); } g.restore(); }
    if (o.decke > 0) { g.save(); g.globalAlpha = Math.min(1, o.decke * 3); g.translate(0, (1 - o.decke) * -120); g.rotate((1 - o.decke) * .5); pfad('M44 -206L98 -198L152 -132L196 -122L190 -106L124 -112L28 -122V-188Z', f, 4.6, '#F6C9BF'); pfad('M60 -198L74 -118M90 -194L112 -114M124 -160L58 -170M150 -132L40 -140', f, 2.6); g.restore(); }
    if (o.schnee > 0) { g.fillStyle = '#fff'; g.strokeStyle = GRAU; g.lineWidth = 3; g.beginPath(); const h = 26 * o.schnee; g.moveTo(-60, -198); g.quadraticCurveTo(-40, -200 - h, 10, -200 - h); g.quadraticCurveTo(66, -200 - h, 72, -199); g.closePath(); g.fill(); g.stroke(); }
  });
  const schneefall = (t, a) => { if (a <= 0) return; g.strokeStyle = '#7FA9C2'; g.lineWidth = 3; g.globalAlpha = a; g.beginPath(); for (const [x, y, k, p] of flocken) { const yy = -430 + ((y + t * .16) % 1) * 430, xx = x + 16 * Math.sin(t * 1.3 + p); for (let i = 0; i < 3; i++) { const w = i * Math.PI / 3 + p; g.moveTo(xx - k * Math.cos(w), yy - k * Math.sin(w)); g.lineTo(xx + k * Math.cos(w), yy + k * Math.sin(w)); } } g.stroke(); g.globalAlpha = 1; };
  const glas = (x, y, h, f, zeichen) => { pfad(`M${x - 17} ${y}V${y - h}H${x + 17}V${y}ZM${x - 13} ${y - h}V${y - h - 11}H${x + 13}V${y - h}`, f, 4, WEISS); if (zeichen) F.text(zeichen, x, y - h / 2 + 13, 38, { ...T, an: 'm', f, deko: true }); };
  const topf = (x, f, t) => { pfad(`M${x - 62} -128V-66Q${x - 62} -52 ${x - 46} -52H${x + 46}Q${x + 62} -52 ${x + 62} -66V-128ZM${x - 74} -112H${x - 62}M${x + 62} -112H${x + 74}`, f, 5, WEISS); pfad(`M${x - 80} -46H${x + 80}V0H${x - 80}Z`, f, 5, WEISS); g.strokeStyle = GRAU; g.lineWidth = 4; for (let i = -1; i < 2; i++) { g.beginPath(); for (let k = 0; k < 12; k++) { const y = -142 - k * 8, q = x + i * 30 + 9 * Math.sin(k * .6 + t * 4 + i); if (k) g.lineTo(q, y); else g.moveTo(q, y); } g.stroke(); } };

  const schweiss = (x, y, t, f) => { for (let i = 0; i < 2; i++) { const p = (t * .9 + i * .5) % 1; pfad(`M${x + i * 26} ${y - p * 34}q-7 13 0 19q7 -6 0 -19Z`, f, 3); } };
  const sonne = (x, y, t, f) => { pfad(`M${x} ${y - 46}A46 46 0 1 0 ${x + .1} ${y - 46}Z`, f, 5); for (let i = 0; i < 8; i++) { const w = i * TAU / 8 + t * .4; g.beginPath(); g.moveTo(x + 62 * Math.cos(w), y + 62 * Math.sin(w)); g.lineTo(x + 80 * Math.cos(w), y + 80 * Math.sin(w)); g.stroke(); } };
  const wolke = (x, y, s, f) => bei(x, y, s, () => pfad('M-92 0Q-134 -2 -130 -40Q-124 -74 -86 -70Q-76 -116 -26 -112Q14 -108 26 -78Q62 -96 88 -66Q132 -64 128 -28Q124 0 92 0Z', f, 5 / s, WEISS));
  const tasse = (x, y, t, f) => { pfad(`M${x - 18} ${y - 34}H${x + 18}V${y - 10}Q${x + 18} ${y} ${x + 8} ${y}H${x - 8}Q${x - 18} ${y} ${x - 18} ${y - 10}ZM${x + 18} ${y - 28}q16 0 16 9t-16 9`, f, 4, WEISS); const q = 5 * Math.sin(t * 4); pfad(`M${x - 6} ${y - 44}q${q} -10 0 -20M${x + 7} ${y - 44}q${-q} -10 0 -20`, GRAU, 3.4); };
  /** Kram, der durch die Luft fliegt: Schuh, Ball, Topf, Buch, Schirm. */
  const kram = (i, f) => pfad(['M-34 14H34Q38 -2 14 -6L2 -30H-30Z', 'M0 -26A26 26 0 1 0 .1 -26ZM-24 -8Q0 8 24 -8', 'M-30 -18H30V10Q30 20 20 20H-20Q-30 20 -30 10ZM-42 -10H-30M30 -10H42', 'M-26 -20H26V20H-26ZM-16 -20V20M-6 -8H16', 'M-34 4Q0 -44 34 4ZM0 4V26q0 10 -12 8'][i % 5], f, 4.5, WEISS);
  /** Liegt bequem: Füße bei (x, y), Kopf nach links oben. */
  const liegt = (x, y, dreh, t, f) => bei(x, y, 1, () => mann(0, 0, { arme: [[2.5, 1.9], [.35 + .03 * Math.sin(t * 2), .5]], beine: [[.1 + .04 * Math.sin(t * 3), .3], [-.02, .02]] }, f, { gross: 300 }), dreh);

  /** Je Kulisse eine Lage in drei Zuständen: 0 vorher, 1 ohne Produkt, 2 mit Produkt. u = 0…1 im Zustand, f = Farbe. Zustand 2 höchstens 340 hoch. */
  const LAGE = {
    suche: (art, u, t, f) => {
      if (art === 2) {
        pfad('M-236 -36Q-262 -250 -226 -268Q-186 -280 -172 -240L-150 -108H-24V-36ZM-218 -36V0M-44 -36V0', f, 6, WEISS); pfad('M22 0V-34M112 0V-34M10 -46H124V-32H10Z', f, 6, WEISS);
        mann(-98, -48, { arme: [[2.6, 1.9], [.9 + .08 * Math.sin(t * 2), .7]], beine: [[1.5, .72 + .05 * Math.sin(t * 5)], [1.42, .8]], lehnen: -.22 }, f); pfad('M196 -96H330M263 -96V0M226 0H300', f, 6); tasse(263, -100, t, f); F.text('♪', 40 + 12 * Math.sin(t * 3), -236 - 16 * Math.abs(Math.sin(t * 2.4)), 64, { s: 'Chivo', g: 700, f, deko: true }); return;
      }
      const auf = art === 1; pfad('M120 0V-372H396V0ZM120 -26H396', f, 6, WEISS);
      if (auf) { pfad('M120 0L66 26V-346L120 -372M396 0L448 26V-346L396 -372M136 -128H380M136 -236H380', f, 5, WEISS); mann(20, 0, { arme: [[1.7 + .4 * Math.sin(t * 11), .2], [1.4 - .4 * Math.sin(t * 11), .3]], beine: [[.35, .2], [-.45, .1]], lehnen: .62 }, f, { art: 'sauer' }); for (let i = 0; i < 6; i++) { const p = (t * .62 + i / 6) % 1; bei(lerp(110, -330 - (i % 3) * 60, p), -190 - Math.sin(p * Math.PI) * (150 + (i % 2) * 70) + p * p * 176, .5 + Math.min(1, p * 5) * .5, () => kram(i, f), -p * 7); } bei(-330, -20, 1, () => kram(0, f), .1); bei(-250, -26, 1, () => kram(1, f)); }
      else { pfad('M258 -372V-26M244 -196V-160M272 -196V-160', f, 5); mann(-120, 0, { arme: [[.75 + .05 * Math.sin(t * 2), 2.25], [-.12, .1]], beine: [[.1, .03], [-.12, .02]] }, f, { art: 'platt' }); F.text('?', -66, -340 - 12 * Math.abs(Math.sin(t * 2.4)), 96, { ...T, f, deko: true }); }
    },
    wolke: (art, u, t, f) => {
      if (art === 2) { sonne(300, -248, t, f); pfad('M-190 -196L128 -52M-120 -164L-60 0M70 -78L10 0M-196 -204q-16 -8 -20 4', f, 6); liegt(120, -66, -1.14, t, f); pfad('M232 -86H336M284 -86V0M254 0H314', f, 6); tasse(284, -90, t, f); const weg = u * 900; if (weg < 700) wolke(-200 + weg, -262, .62, f); return; }
      const nah = art === 1 ? 1 : E.beide(u), x = art === 1 ? 16 * Math.sin(t * .9) : -120; g.strokeStyle = GRAU; g.lineWidth = 5; if (!art) { g.beginPath(); for (let i = 0; i < 6; i++) { const q = 540 - ((i * 190 + t * 150) % 1140); g.moveTo(q, 16); g.lineTo(q + 70, 16); } g.stroke(); }
      const wx = art === 1 ? x + 10 : lerp(380, 110, nah), wy = art === 1 ? -372 : -318;
      if (art === 1) { g.strokeStyle = '#5E9AB8'; g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 22; i++) { const p = (t * 1.5 + i * .37) % 1, q = wx - 120 + (i * 47) % 246; g.moveTo(q, wy + 10 + p * 356); g.lineTo(q - 5, wy + 32 + p * 356); } g.stroke(); pfad(`M${x - 170} 6Q${x - 60} -12 ${x + 60} 0T${x + 190} 8Q${x} 26 ${x - 170} 6Z`, '#5E9AB8', 4, 'rgba(120,175,205,.35)'); }
      mann(x, 0, art === 1 ? { arme: [[.12, .1], [-.1, .1]], beine: [[.1, .04], [-.1, .04]], lehnen: .16, kopf: .5 } : HALTUNG.gehen(t * .8), f, { art: art === 1 ? 'sauer' : 'froh' });
      wolke(wx, wy, art === 1 ? 1.15 : .62, f); if (art === 1 && (t * 1.3) % 1 < .18) pfad(`M${wx + 40} ${wy + 6}l-22 44h26l-24 46`, f, 6);
    },
    berg: (art, u, t, f) => {
      if (art === 2) { pfad('M-440 -120Q-120 -112 60 -52T440 0', f, 6); const p = (t * .42) % 1, x = lerp(-400, 420, p), y = (q) => (q < 60 ? lerp(-120, -52, E.beide((q + 440) / 500)) : lerp(-52, 0, Math.sin((q - 60) / 380 * Math.PI / 2))), w = Math.atan2(y(x + 40) - y(x - 40), 80); bei(x, y(x), 1, () => { pfad('M-62 -34H66L82 -52M-62 -34L-74 -62', f, 6); for (const q of [-38, 42]) { pfad(`M${q} -32A16 16 0 1 0 ${q + .1} -32Z`, f, 5, WEISS); } mann(-22, -40, { arme: [[2.6 + .2 * Math.sin(t * 8), .2], [2.2 - .2 * Math.sin(t * 8), .3]], beine: [[1.5, .5], [1.42, .55]], lehnen: -.12 }, f, { gross: 280 }); g.strokeStyle = GRAU; g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 3; i++) { g.moveTo(-100, -50 - i * 44); g.lineTo(-160 - (i % 2) * 40, -50 - i * 44); } g.stroke(); }, w); return; }
      pfad('M-440 3H-170Q-60 3 60 -80T440 -300', f, 6); const zug = art === 1 ? Math.sin(t * 2.1) : -1, s = art === 1 ? .5 + .28 * zug : 0, bx = lerp(-30, 210, s), by = lerp(-118, -262, s), dreh = bx * .012;
      bei(bx, by, 1, () => pfad('M-86 10Q-96 -50 -46 -80Q8 -104 58 -74Q102 -36 86 26Q62 86 0 88Q-66 80 -86 10ZM-30 -40l24 22M20 34l26 -12M-40 26l16 14', f, 6, WEISS), dreh);
      if (art === 1) { mann(bx - 156, lerp(-4, -92, s), { arme: [[1.72, .05], [1.5, .1]], beine: [[-.1 + .5 * Math.sin(t * 6), .5], [-.5 - .4 * Math.sin(t * 6), .3]], lehnen: .6 }, f, { art: 'sauer' }); schweiss(bx - 116, by - 150, t, f); }
      else { mann(-250, 0, { arme: [[2.35, 1.5], [-.1, .1]], beine: [[.1, .02], [-.12, .02]], kopf: -.25 }, f, { art: 'platt' }); F.text('?', -230, -346 - 10 * Math.abs(Math.sin(t * 2.4)), 90, { ...T, f, deko: true }); }
    },
    rad: (art, u, t, f) => {
      if (art === 2) { const w = .07 * Math.sin(t * 1.8); for (const s of [-1, 1]) pfad(`M${s * 330} 0Q${s * 316} -120 ${s * 330} -250M${s * 330} -250q-70 -34 -96 14M${s * 330} -250q70 -34 96 14M${s * 330} -250q-20 -66 -74 -60M${s * 330} -250q26 -66 78 -56`, f, 6); g.save(); g.translate(0, -230); g.rotate(w); pfad('M-322 0Q-230 60 -180 84Q0 176 180 84Q230 60 322 0', f, 6); liegt(146, 88, -1.42, t, f); pfad('M-196 78Q0 186 196 78Q0 214 -196 78Z', f, 5, WEISS); g.restore(); F.text('Zzz', -90, -232 - 12 * Math.sin(t * 2.4), 62, { ...T, f, deko: true }); return; }
      const lauf = art === 1 ? t * 5 : 0, R = 186, x = 150, y = -204; pfad(`M${x - 110} 0L${x} ${y}L${x + 110} 0M${x - 140} 0H${x + 140}`, f, 6); g.beginPath(); g.arc(x, y, R, 0, TAU); g.fillStyle = WEISS; g.fill(); g.strokeStyle = f; g.lineWidth = 6; g.stroke(); g.lineWidth = 4; g.beginPath(); g.arc(x, y, R - 16, 0, TAU); for (let i = 0; i < 18; i++) { const w = i * TAU / 18 - lauf; g.moveTo(x + (R - 16) * Math.cos(w), y + (R - 16) * Math.sin(w)); g.lineTo(x + R * Math.cos(w), y + R * Math.sin(w)); } g.stroke();
      if (art === 1) { mann(x - 14, y + R - 18, HALTUNG.rennen(t * 1.9), f, { gross: 286, art: 'sauer' }); schweiss(x - 90, y - 60, t, f); } else { mann(-170, 0, HALTUNG.zeigen(), f, { art: 'platt' }); }
    },
    eis: (art, u, t, f) => {
      const nacht = art === 0;
      if (nacht) { schneefall(t, 1); pfad('M356 -404A44 44 0 1 0 392 -344A36 36 0 0 1 356 -404Z', f, 5); }
      else sonne(350, -304, t, f);
      if (nacht && f === ROT) { bei(120, 0, 1, () => auto(f, { schnee: u, decke: E.wucht(seg(u, .2, .6)) })); mann(-214, 0, { arme: [[lerp(2.2, 1.5, seg(u, .2, .6)), .1], [lerp(2, 1.4, seg(u, .2, .6)), .2]], beine: [[.15, .05], [-.15, .05]], lehnen: .08 }, f); }
      else if (nacht) { bei(120, 0, 1, () => auto(f, { schnee: u, eis: seg(u, .4, 1) })); const x = lerp(-200, -330, E.beide(seg(u, .25, 1))); mann(x, 0, u < .25 ? HALTUNG.stehen(t) : HALTUNG.gehen(t * 1.1), f, { spiegel: true, art: 'platt' }); if (u > .3) F.text('Zzz', x - 66, -346 - 10 * Math.sin(t * 3), 50, { ...T, f, deko: true }); }
      else if (art === 1) { bei(120, 0, 1, () => auto(f, { eis: 1, schnee: 1 })); const q = Math.sin(t * 13); mann(-206, 0, { arme: [[2.02 + .22 * q, .15], [1.5, .7]], beine: [[.3, .15], [-.3, .05]], lehnen: .24 + .05 * q }, f, { art: 'sauer' }); g.fillStyle = '#5E9AB8'; for (let i = 0; i < 7; i++) { const p = (t * 1.6 + i / 7) % 1; g.fillRect(-90 - p * 60 * (1 + i % 3), -240 - Math.sin(p * Math.PI) * 60 + p * 180, 8, 8); } schweiss(-150, -352, t, f); }
      else { const los = E.ein(seg(u, .5, 1)) * -900; const ab = E.beide(seg(u, .02, .3)); bei(120 + los, 0, 1, () => { if (los < -4) { g.strokeStyle = GRAU; g.lineWidth = 5; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(330, -60 - i * 46); g.lineTo(420 + (i % 2) * 60, -60 - i * 46); g.stroke(); } } auto(f, { fahrt: los * .02, decke: 1 - ab }); }); if (u < .5) mann(lerp(-214, -120, E.beide(seg(u, .3, .48))), 0, { arme: [[lerp(1.5, 2.8, ab), .1], [lerp(1.4, 2.5, ab), .2]], beine: [[.15, .05], [-.15, .05]] }, f); }
    },
    handy: (art, u, t, f) => {
      const huckel = Math.max(0, Math.sin(t * 7)) * 5; g.strokeStyle = GRAU; g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 6; i++) { const x = -480 + ((i * 190 + t * 420) % 1140); g.moveTo(x, 16); g.lineTo(x + 80, 16); } g.stroke(); for (let i = 0; i < 2; i++) { const x = -560 + ((i * 600 + t * 170) % 1200); pfad(`M${x} 0V-150M${x - 46} -130a46 60 0 1 1 92 0a46 40 0 1 1 -92 0Z`, GRAU, 4); }
      bei(40, -huckel, 1.24, () => { auto(f, { fahrt: t * 9, innen: true }); const wild = art === 1; mann(26, -58, { arme: wild ? [[.9 + .5 * Math.sin(t * 6), .3], [1.3, .3]] : [[1.35, .25], [1.25, .4]], beine: [[1.5, .7], [1.45, .8]], lehnen: wild ? .3 : -.05 }, f, { gross: 268, spiegel: true, art: art === 1 ? 'sauer' : 'froh' }); pfad('M-78 -178L-54 -128', f, 7); pfad('M-122 -168H-86', f, 4);
        const handy = (x, y, w) => { g.save(); g.translate(x, y); g.rotate(w); pfad('M-17 -31H17V31H-17Z', f, 4.5, f === ROT ? '#F6C9BF' : '#EDEAE0'); pfad('M-5 24H5', f, 3); g.restore(); };
        if (art === 0) handy(-106 + 7 * Math.sin(t * 7), -200, -.1 + .1 * Math.sin(t * 7)); else if (wild) { const p = (t * .85) % 1; handy(-106 + Math.sin(p * 9) * 54, -196 - Math.sin(p * Math.PI) * 46 + p * p * 150, p * 9); F.text('!', 60, -262, 80, { ...T, f, deko: true }); } else { const zu = E.feder(seg(u, .05, .25)); handy(-108, -206, 0); pfad(`M-108 -172V-168M${-108 - 24 - (1 - zu) * 22} -222v32h8M${-108 + 24 + (1 - zu) * 22} -222v32h-8M-124 -170H-92`, f, 7); pfad('M-106 -220l-7 14h10l-7 14', f, 3.6); if (u > .3) F.text('♪', 90 + 10 * Math.sin(t * 4), -276 - 14 * Math.abs(Math.sin(t * 3)), 66, { s: 'Chivo', g: 700, f, deko: true }); } });
    },
    schrank: (art, u, t, f) => {
      const zug = art === 2 ? E.beide(seg(u, .08, .4)) : 0, K = [[-20, 92], [26, 70], [72, 104], [118, 78], [164, 96], [210, 66], [256, 88], [302, 80]];
      pfad('M-60 -8V-236H350V-8ZM-76 -256H366V-236H-76Z', f, 6, WEISS); if (art !== 2) topf(-352, f, t); g.save();
      if (art === 1) { K.forEach(([x, h], i) => { const p = (t * .55 + i / 8) % 1; if (i > 5) glas(x, -10, h, f, i === 7 ? 'S' : ''); else { const xx = lerp(-10, -250 - i * 34, p), yy = -90 - Math.sin(p * Math.PI) * (170 + i * 14) + p * 80; g.save(); g.translate(xx, yy); g.rotate(-p * 7); glas(0, 30, h * .8, f); g.restore(); } }); mann(-26, 0, { arme: [[1.5 + .3 * Math.sin(t * 9), .1], [1.3 - .3 * Math.sin(t * 9), .1]], beine: [[-.7, 1.7], [-.3, 1.3]], lehnen: 1.32 }, f, { gross: 316, art: 'sauer' }); }
      else { const dx = -zug * 330; if (art === 2) { pfad(`M${-56 + dx} -12H346M${-56 + dx} -12V-34`, f, 8); } K.forEach(([x, h], i) => glas(x + dx, -14, h, f, i === 7 ? 'S' : '')); if (art === 0) mann(-190, 0, HALTUNG.zeigen(), f, { art: 'platt' }); else { const da = E.beide(seg(u, .45, .65)); mann(-420 + 12 * Math.sin(t * 2), 0, da > 0 ? HALTUNG.jubeln(t * 1.2) : { arme: [[1.05, .1], [.9, .3]], beine: [[-.35, .1], [.25, .3]], lehnen: -.28 }, f); } }
      g.restore();
    }
  }[cfg.szene];

  const hook = F.satz(cfg.hook, 128, 850, 280, T), { b: pb, dreh } = P.stell(620, 400), pw = pb * (Math.cos(dreh) + P.v * Math.abs(Math.sin(dreh))), ph = pb * (Math.abs(Math.sin(dreh)) + P.v * Math.cos(dreh)), je = z.zwei - z.eins;
  F.klang(0, 'stift', .6); F.klang(.35, 'stift', .5); F.klang(z.lage, 'wisch', .6); F.klang(z.lage + .3, 'kratz', .8); F.klang(z.lage + 1.1, 'kratz', .8); F.klang(z.lage + 1.7, 'fehler', .4); F.klang(z.eins, 'whoosh', .7); F.klang(z.eins + .35, 'plopp', .9); F.klang(z.eins + je * .45, 'haken', .7); cfg.fakten.slice(0, 3).forEach((_, i) => F.klang(z.zwei + .15 + i * .5, 'stift', .8)); F.klang(z.ende + .2, 'stempel', .6);
  const boden = (f) => { if (cfg.szene !== 'berg') pfad('M-440 3H440', f, 6); };
  const kringel = (x, y, rx, ry, p, f, lw = 7) => { g.strokeStyle = f; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 60 * p; i++) { const w = -2.2 + i / 60 * TAU * 1.12, q = 1 + .035 * Math.sin(i * .31) + i * .0007; const a = [x + rx * q * Math.cos(w), y + ry * q * Math.sin(w)]; if (i) g.lineTo(...a); else g.moveTo(...a); } g.stroke(); };

  return (t) => {
    g.drawImage(blatt, 0, 0); const w = Math.floor(t * 8); g.save(); g.translate(((w * 7) % 3 - 1) * .8, ((w * 5) % 3 - 1) * .8);
    const rot = E.beide(seg(t, z.eins - .15, z.eins + .45)), schluss = E.beide(seg(t, z.ende - .1, z.ende + .4)), raus = 1 - schluss;
    if (rot < 1) { // zwei Zeilen: oben Schwarz, unten Rot
      const u0 = seg(t, .1, z.lage), nah = E.beide(seg(t, z.lage - .1, z.lage + .4));
      bei(491 - rot * 1300, lerp(970, 1180, nah), lerp(1, 1.12, nah), () => { boden(TINTE); LAGE(t < z.lage ? 0 : 1, t < z.lage ? u0 : seg(t, z.lage, z.eins), t, TINTE); });
      if (nah < 1) bei(491, 1470 + nah * 900, 1, () => { boden(ROT); LAGE(0, u0, t, ROT); });
    }
    if (rot > 0) {
      if (raus > 0) { g.globalAlpha = raus; bei(491 + (1 - rot) * 1300, 1500, .98, () => { boden(ROT); const u = clamp((t - z.eins) / (z.ende - z.eins)); LAGE(2, cfg.szene === 'eis' ? clamp(u * 1.15) : u, t, ROT); if (cfg.szene === 'eis') { const neu = E.beide(seg(u, .84, .94)); if (neu > 0) { g.strokeStyle = TINTE; g.lineWidth = 6; g.globalAlpha = raus; bei((1 - neu) * 1000, 0, .9, () => LAGE(1, 1, t, TINTE)); } } }); g.globalAlpha = 1; }
      const p = E.feder(seg(t, z.eins + .25, z.eins + .8)), k = lerp(1, Math.min(1.35, 590 / ph, 760 / pw), schluss), y = lerp(690, 640, schluss) - (F.zeilen(cfg.ende.name, 68, 850, T).length - 1) * 60 * schluss, b = pb * k * p;
      if (p > 0) { P.zeig(491, y, b, { dreh: dreh + .015 * Math.sin(t * 2) }); kringel(491, y, Math.min(420, Math.max(pw * k * p * .62, 250)), Math.max(ph * k * p * .66, 170), seg(t, z.eins + .6, z.eins + 1.1) * raus, ROT); }
      const n = `${cfg.der} ${cfg.wort}`; F.text(n, 60, 392, F.passend(n, 116, 850, T), { ...T, f: TINTE, a: raus * seg(t, z.eins + .3, z.eins + .5) });
      cfg.fakten.slice(0, 3).forEach((s, i) => { const ab = z.zwei + .15 + i * .5, q = seg(t, ab, ab + .35); if (q <= 0) return; const px = F.passend(s, 60, 700, T); g.save(); g.globalAlpha = 1 - seg(t, z.ende - .25, z.ende); g.beginPath(); g.rect(0, 900, 60 + 860 * q, 400); g.clip(); pfad(`M66 ${978 + i * 66}l14 16l26 -38`, ROT, 7); F.text(s, 126, 996 + i * 66, px, { ...T, f: TINTE }); g.restore(); });
    }
    const a = 1 - seg(t, z.lage - .15, z.lage); if (a > 0) hook.zl.forEach((s, i) => F.text(s, 60, 290 + hook.px * .86 + i * hook.px * 1.0, hook.px, { ...T, f: TINTE, a }));
    if (t >= z.lage && t < z.eins) { const q = F.satz(cfg.lage, 128, 850, 280, T), a2 = Math.min(seg(t, z.lage, z.lage + .2), 1 - seg(t, z.eins - .15, z.eins)); q.zl.forEach((s, i) => F.text(s, 60, 290 + q.px * .86 + i * q.px, q.px, { ...T, f: TINTE, a: a2 })); }
    if (t >= z.ende) F.tafel(t, { ab: z.ende + .15, x: 60, y: 1150, u: 1508, b: 850, name: { ...T, px: 68, f: TINTE }, preis: { ...T, px: 200, f: ROT }, knopf: { ...T, px: 60, bg: ROT, f: '#fff', r: 18, h: 106 }, versand: { ...T, px: 48, f: TINTE } });
    g.restore();
    F.kennung({ ...T, px: 34, r: 12, voll: [TINTE, WEISS], leer: [WEISS, TINTE, TINTE], linie: 4 });
  };
}
