// Papier und Licht: Berge, Viadukt und Dorf aus blauem Papier, dahinter brennt warmes Licht. Der Zug fährt durch die Nacht, ein Fenster ist noch dunkel.

import { W, H, MITTE, TAU, E, seg, clamp, lerp, gemalt, wuerfel } from '../film.js';
import { glut, funke, koernung } from '../bild.js';
import { produkt } from '../produkt.js';

const HELL = '#FFE9B4', WARM = '#FFC25A', TIEF = '#050F33';
const FX = 491, FY = 872, FB = 660, FH = 760, DORF = 190 / FB;   // Fenster in groß und sein Maßstab im Dorf
const vieleck = (p) => { const d = new Path2D(); p.forEach(([x, y], i) => (i ? d.lineTo(x, y) : d.moveTo(x, y))); d.closePath(); return d; };
const bogen = (x, y, b, h) => { const d = new Path2D(), r = b / 2; d.moveTo(x - r, y + h / 2); d.lineTo(x - r, y - h / 2 + r); d.arc(x, y - h / 2 + r, r, Math.PI, 0); d.lineTo(x + r, y + h / 2); d.closePath(); return d; };

/** Ein Blatt Papier: Verlauf, Schatten nach hinten, helle Schnittkante. */
function blatt(q, d, oben, unten, y0, y1, tief = 26, kante = .42) {
  const v = q.createLinearGradient(0, y0, 0, y1); v.addColorStop(0, oben); v.addColorStop(1, unten);
  q.save(); q.shadowColor = 'rgba(0,4,26,.85)'; q.shadowBlur = tief; q.shadowOffsetY = tief * .25; q.fillStyle = v; q.fill(d); q.restore();
  q.save(); q.clip(d); q.strokeStyle = `rgba(176,206,255,${kante})`; q.lineWidth = 6; q.stroke(d); q.restore();
}
/** Falz: dunkle Linie, daneben ein heller Rand. */
function falz(q, p, lw = 5) {
  q.lineCap = q.lineJoin = 'round';
  for (const [dx, f, b] of [[lw * .8, 'rgba(150,186,255,.42)', lw * .5], [0, 'rgba(4,14,58,.72)', lw]]) { q.strokeStyle = f; q.lineWidth = b; q.beginPath(); p.forEach(([x, y], i) => { if (!i) q.moveTo(x + dx, y + dx * .4); else { const [a, c] = p[i - 1]; q.quadraticCurveTo(a + dx, c + dx * .4, (a + x) / 2 + dx, (c + y) / 2 + dx * .4); } }); q.stroke(); }
}
function berg(q, x, fuss, breit, hoch, f, r) {
  const l = [], k = [], e = [];
  for (let i = 0; i <= 7; i++) { const p = i / 7, j = i && i < 7 ? 1 : 0, y = fuss - hoch * (1 - p); l.push([x - breit * p ** 1.25 + r.von(-1, 1) * breit * .03 * j, y]); e.push([x + breit * p ** 1.25 + r.von(-1, 1) * breit * .03 * j, y]); k.push([x + (i % 2 ? .13 : -.02) * breit * p * 1.5, y]); }
  const form = vieleck([...l].reverse().concat(e.slice(1))); blatt(q, form, f[0], f[1], fuss - hoch, fuss, 34);
  q.save(); q.clip(form);
  q.fillStyle = 'rgba(3,12,56,.3)'; q.fill(vieleck([...k, ...[...e].reverse()]));
  // Schneehaube mit Zacken
  const zack = [], n = 7, hy = fuss - hoch * .7; for (let i = 0; i <= n; i++) zack.push([x + breit * .36 * (1 - 2 * i / n), hy + (i % 2 ? 34 : -20) + r.von(-9, 9)]);
  const haube = vieleck([[x, fuss - hoch - 20], [x + breit * .4, hy - 10], ...zack, [x - breit * .4, hy - 10]]); blatt(q, haube, '#C9DCFF', '#7FA3EE', fuss - hoch, hy, 14, .7);
  q.fillStyle = 'rgba(20,50,140,.32)'; q.fill(vieleck([...k, ...[...e].reverse()]));
  for (let m = 1; m <= 3; m++) { const y = fuss - hoch * (.62 - m * .17), b = breit * ((hoch - (fuss - y) * -1 - hoch) / hoch + 1); falz(q, Array.from({ length: 11 }, (_, i) => [x - b * 1.1 + b * 2.2 * i / 10, y + Math.sin(i * 1.5 + m * 2 + x) * hoch * .035 - Math.abs(i - 5) * -hoch * .012]), 5); }
  falz(q, k, 6); q.restore();
}
function tanne(q, x, fuss, h, f = ['#1A46A6', '#0B2468']) {
  blatt(q, vieleck([[x - h * .035, fuss], [x + h * .035, fuss], [x + h * .035, fuss - h * .2], [x - h * .035, fuss - h * .2]]), '#0A1A4E', '#0A1A4E', fuss - h, fuss, 6, .2);
  for (let i = 0; i < 3; i++) { const u = fuss - h * (.12 + i * .25), b = h * (.3 - i * .07), d = vieleck([[x, u - h * .42], [x + b, u], [x + b * .5, u - h * .03], [x, u + h * .015], [x - b * .5, u - h * .03], [x - b, u]]); blatt(q, d, f[0], f[1], u - h * .42, u, 12); q.save(); q.clip(d); q.fillStyle = 'rgba(3,12,56,.34)'; q.fillRect(x, 0, b, 4000); q.restore(); }
}
/** Haus mit Giebel. fenster = [[x, y, b, h]…], loch schneidet eins davon aus. */
function haus(q, x, fuss, b, h, dach, f, fenster, r) {
  const wand = vieleck([[x - b / 2, fuss], [x - b / 2, fuss - h], [x, fuss - h - dach], [x + b / 2, fuss - h], [x + b / 2, fuss]]);
  blatt(q, vieleck([[x + b * .2, fuss - h - dach * 1.02], [x + b * .34, fuss - h - dach * 1.02], [x + b * .34, fuss - h - dach * .2], [x + b * .2, fuss - h - dach * .2]]), '#2B57BE', '#17357F', fuss - h - dach, fuss - h, 16);
  blatt(q, wand, f[0], f[1], fuss - h - dach, fuss, 38);
  q.save(); q.clip(wand); q.lineWidth = 3; for (let y = fuss - 26; y > fuss - h - dach; y -= 34) for (let k = 0, xx = x - b / 2 - 30 + (y / 34 % 2 | 0) * 30; xx < x + b / 2; xx += 62, k++) if (r() < .36) { q.strokeStyle = 'rgba(4,14,58,.4)'; q.strokeRect(xx, y, 54, 27); q.strokeStyle = 'rgba(150,186,255,.13)'; q.strokeRect(xx + 2, y + 2, 54, 27); } q.restore();
  // Dach mit Schnee, unten in weichen Bögen
  const d = new Path2D(), u = b * .09, dick = 58; d.moveTo(x, fuss - h - dach - 46); d.lineTo(x + b / 2 + u, fuss - h + dach * .12 - 24); d.lineTo(x + b / 2 + u, fuss - h + dach * .12 + 16);
  for (const s of [1, -1]) { const n = 5; for (let i = 0; i < n; i++) { const p0 = s > 0 ? 1 - i / n : i / n, p1 = s > 0 ? 1 - (i + 1) / n : (i + 1) / n, g0 = [x + s * (b / 2 + u) * p0, fuss - h - dach + (dach * 1.12) * p0 + dick - 40], g1 = [x + s * (b / 2 + u) * p1, fuss - h - dach + (dach * 1.12) * p1 + dick - 40]; d.quadraticCurveTo((g0[0] + g1[0]) / 2, (g0[1] + g1[1]) / 2 + 40, g1[0], g1[1]); } }
  d.lineTo(x - b / 2 - u, fuss - h + dach * .12 - 24); d.closePath(); blatt(q, d, '#DCE8FF', '#8FB0F2', fuss - h - dach, fuss - h, 22, .9);
  for (const [fx, fy, fb, fh, aus] of fenster) { const w = bogen(fx, fy, fb, fh); blatt(q, bogen(fx, fy, fb + 26, fh + 26), '#6C93E6', '#3F6BCB', fy - fh / 2, fy + fh / 2, 10); if (aus) continue; const v = q.createRadialGradient(fx, fy + fh * .1, 4, fx, fy, fh * .8); v.addColorStop(0, '#FFF1C4'); v.addColorStop(.5, WARM); v.addColorStop(1, '#D9812C'); q.fillStyle = v; q.fill(w); q.strokeStyle = '#1B3F95'; q.lineWidth = 7; q.beginPath(); q.moveTo(fx, fy - fh / 2); q.lineTo(fx, fy + fh / 2); q.moveTo(fx - fb / 2, fy); q.lineTo(fx + fb / 2, fy); q.stroke(); blatt(q, vieleck([[fx - fb / 2 - 20, fy + fh / 2 + 4], [fx + fb / 2 + 20, fy + fh / 2 + 4], [fx + fb / 2 + 14, fy + fh / 2 + 24], [fx - fb / 2 - 14, fy + fh / 2 + 24]]), '#DCE8FF', '#A9C3F7', fy, fy + fh, 8); }
}

export async function baue(F) {
  await F.schriften({ Laterne: 'lilita-one-400', Klein: ['fredoka-600', '600'] });
  const { cfg, g, z } = F, P = await produkt(F), L = { s: 'Laterne', g: 400 }, N = { s: 'Klein', g: 600 }, lok = cfg.id === 108, pilz = cfg.id === 83, GLEIS = 1190;
  const r = wuerfel(cfg.saat), warm = funke(WARM, 128, .1), kalt = funke('#CFE0FF', 64, .3);
  const himmel = gemalt(W, H, (q) => { const v = q.createLinearGradient(0, 0, 0, 1300); v.addColorStop(0, TIEF); v.addColorStop(1, '#14307C'); q.fillStyle = v; q.fillRect(0, 0, W, H); for (let i = 0; i < 95; i++) { const x = r() * W, y = r() * 1050, s = r.von(2, 5.2); q.fillStyle = `rgba(255,240,200,${r.von(.35, 1)})`; q.beginPath(); q.arc(x, y, s / 2 + .6, 0, TAU); q.fill(); } });
  const mond = gemalt(300, 300, (q) => { const v = q.createRadialGradient(140, 130, 10, 150, 150, 120); v.addColorStop(0, '#FFFBEA'); v.addColorStop(1, '#FFE7A6'); const d = new Path2D(); d.arc(150, 150, 104, 0, TAU); blatt(q, d, '#FFFBEA', '#FFE29A', 40, 260, 24, .9); q.save(); q.clip(d); q.fillStyle = 'rgba(214,166,84,.24)'; for (const [x, y, s] of [[118, 118, 24], [180, 160, 34], [132, 196, 18], [196, 96, 14]]) { q.beginPath(); q.arc(x, y, s, 0, TAU); q.fill(); } q.restore(); });
  const weit = gemalt(1500, 1400, (q) => { for (const [x, h, b] of [[1400, 860, 470], [60, 800, 430], [980, 700, 400], [520, 930, 480]]) berg(q, x, 1390, b, h, ['#2750AE', '#12307C'], r); });
  const nah = gemalt(1700, 1400, (q) => { for (const [x, h, b] of [[1560, 600, 380], [180, 560, 360], [800, 640, 400], [1190, 520, 340]]) berg(q, x, 1390, b, h, ['#1A3F95', '#0A2262'], r); });
  const bruecke = gemalt(1800, 900, (q) => { // Viadukt: Oberkante bei y = 40 liegt auf GLEIS
    const d = new Path2D(); d.rect(0, 40, 1800, 860); for (let x = 60; x < 1800; x += 200) d.addPath(new Path2D(`M${x} 900V230a70 88 0 0 1 140 0V900Z`)); const v = q.createLinearGradient(0, 40, 0, 900); v.addColorStop(0, '#17378C'); v.addColorStop(1, '#081B57'); q.save(); q.shadowColor = 'rgba(0,4,26,.9)'; q.shadowBlur = 30; q.fillStyle = v; q.fill(d, 'evenodd'); q.restore(); q.save(); q.clip(d, 'evenodd'); q.strokeStyle = 'rgba(160,194,255,.5)'; q.lineWidth = 6; q.stroke(d); q.restore();
    blatt(q, vieleck([[0, 30], [1800, 30], [1800, 62], [0, 62]]), '#3E6CCF', '#2650B0', 30, 62, 16); q.fillStyle = '#DCE8FF'; for (let x = 0; x < 1800; x += 26) q.fillRect(x, 66, 14, 5); });
  const vorn = gemalt(1800, 700, (q) => { blatt(q, new Path2D('M0 360C300 250 620 420 900 330S1500 260 1800 380V700H0Z'), '#A9C3F7', '#4A74D2', 250, 700, 40, .9); for (const [x, h] of [[90, 330], [240, 240], [430, 370], [700, 260], [880, 340], [1130, 250], [1330, 370], [1560, 280], [1720, 340]]) tanne(q, x, 400 + 30 * Math.sin(x), h); blatt(q, new Path2D('M0 480C260 400 520 540 860 470S1480 420 1800 500V700H0Z'), '#DCE8FF', '#6F96E8', 430, 700, 34, .9); });
  // Zug, Lok zeigt nach rechts
  const licht = (q, x, y, b, h) => { const v = q.createLinearGradient(0, y, 0, y + h); v.addColorStop(0, '#FFF3CC'); v.addColorStop(1, '#FFB84A'); q.fillStyle = v; q.beginPath(); q.roundRect(x, y, b, h, 5); q.fill(); };
  const rad = (q, x, y, s) => { blatt(q, (() => { const d = new Path2D(); d.arc(x, y, s, 0, TAU); return d; })(), '#3F6BCB', '#1B3F95', y - s, y + s, 6, .7); q.fillStyle = '#0A1E5C'; q.beginPath(); q.arc(x, y, s * .4, 0, TAU); q.fill(); };
  const lokbild = gemalt(480, 280, (q) => { const f = ['#122E7E', '#08184E'];
    blatt(q, vieleck([[30, 210], [30, 74], [170, 74], [170, 210]]), ...f, 60, 220, 10); blatt(q, vieleck([[14, 58], [186, 58], [178, 80], [22, 80]]), '#DCE8FF', '#8FB0F2', 58, 80, 8, .9); licht(q, 52, 96, 42, 54); licht(q, 108, 96, 42, 54);
    const k = new Path2D(); k.roundRect(160, 112, 250, 98, [10, 44, 20, 0]); blatt(q, k, '#1C429F', '#0A1C58', 112, 210, 10); q.fillStyle = 'rgba(176,206,255,.35)'; for (const x of [214, 278, 342]) q.fillRect(x, 114, 7, 94);
    blatt(q, vieleck([[336, 118], [330, 44], [320, 24], [392, 24], [382, 44], [376, 118]]), ...f, 24, 118, 10); const dom = new Path2D(); dom.roundRect(232, 84, 50, 36, [24, 24, 0, 0]); blatt(q, dom, ...f, 84, 120, 8); blatt(q, vieleck([[396, 206], [446, 250], [392, 250]]), '#2B57BE', '#17357F', 206, 250, 8);
    blatt(q, vieleck([[20, 206], [410, 206], [410, 226], [20, 226]]), '#2B57BE', '#17357F', 206, 226, 8); for (const [x, s] of [[70, 34], [152, 34], [234, 34], [316, 24], [374, 24]]) rad(q, x, 250 - s + 2, s); q.strokeStyle = '#8FB0F2'; q.lineWidth = 7; q.beginPath(); q.moveTo(70, 220); q.lineTo(234, 220); q.stroke(); q.fillStyle = '#FFF6D8'; q.beginPath(); q.arc(406, 140, 15, 0, TAU); q.fill(); });
  const wagen = gemalt(360, 220, (q) => { const k = new Path2D(); k.roundRect(12, 44, 332, 126, 10); blatt(q, k, '#122E7E', '#08184E', 44, 170, 10); blatt(q, vieleck([[4, 50], [20, 24], [336, 24], [352, 50]]), '#DCE8FF', '#8FB0F2', 24, 50, 8, .9); for (let i = 0; i < 5; i++) licht(q, 32 + i * 62, 68, 44, 54); q.fillStyle = '#3F6BCB'; q.fillRect(12, 138, 332, 7); for (const x of [66, 128, 236, 298]) rad(q, x, 176, 21); });
  const puff = gemalt(200, 160, (q) => { const d = new Path2D('M40 126a34 34 0 0 1 4-66 42 42 0 0 1 78-22 36 36 0 0 1 40 44 28 28 0 0 1-6 48Z'); blatt(q, d, '#B9CFFA', '#6A90E2', 20, 130, 14, .9); });
  const zug = (x, y, t, wagenzahl) => { g.save(); g.translate(x, y); for (let i = 0; i < wagenzahl; i++) g.drawImage(wagen, -480 - i * 344 - 344, -200 + 2 * Math.sin(t * 15 + i * 2)); g.drawImage(lokbild, -470, -254 + 2 * Math.sin(t * 15)); g.globalCompositeOperation = 'lighter'; g.drawImage(warm, -170, -240, 220, 220); g.restore(); };
  // Dorf: Haus in der Mitte mit dem einen Fenster
  const mb = FB * DORF, mh = FH * DORF, MX = 491, MY = 1180;
  const dorf = gemalt(W, H, (q) => { const f1 = ['#2550B4', '#11307F'], f2 = ['#1E459F', '#0D276B'];
    tanne(q, 742, 1560, 470); tanne(q, 236, 1560, 400); haus(q, 92, 1600, 300, 300, 190, f2, [[92, 1420, 92, 124], [92, 1200, 58, 74]], r); haus(q, 912, 1600, 320, 350, 200, f2, [[846, 1390, 82, 112], [966, 1390, 82, 112], [906, 1174, 60, 76]], r); tanne(q, 1052, 1640, 430);
    haus(q, MX, 1640, 430, 500, 260, f1, [[MX, MY, mb, mh, true], [MX - 112, 1470, 84, 118], [MX + 112, 1470, 84, 118]], r); blatt(q, new Path2D(`M${MX - 48} 1640V1470a48 48 0 0 1 96 0V1640Z`), '#5F88E0', '#2F5DC2', 1420, 1640, 12);
    blatt(q, new Path2D('M-20 1610C160 1560 330 1640 520 1604S900 1560 1100 1620V1940H-20Z'), '#DCE8FF', '#5E88E0', 1560, 1900, 40, .9); tanne(q, 60, 1760, 330); tanne(q, 1000, 1790, 380); blatt(q, new Path2D('M-20 1740C200 1690 420 1770 640 1730S960 1700 1100 1740V1940H-20Z'), '#F0F5FF', '#7FA3EE', 1690, 1920, 34, .9);
    q.globalCompositeOperation = 'destination-out'; q.shadowColor = 'transparent'; q.fillStyle = '#000'; q.fill(bogen(MX, MY, mb, mh)); });
  // Hauswand ganz nah, mit Läden und verschneiter Fensterbank
  const wand = gemalt(1500, 2700, (q) => { q.translate(-(FX - 750), 420); const v = q.createLinearGradient(0, 200, 0, H); v.addColorStop(0, '#1A3E94'); v.addColorStop(1, '#0B2260'); q.fillStyle = v; q.fillRect(-400, -500, 2000, 3000);
    for (let y = -444, k = 0; y < 2300; y += 106, k++) for (let x = -392 + (k % 2) * 110; x < 1300; x += 222) if (r() < .55) { const d = new Path2D(); d.roundRect(x + 6, y + 6, 206, 92, 7); blatt(q, d, r() < .5 ? '#2149A4' : '#1B3F93', '#122E78', y, y + 92, 9, .22); }
    for (const s of [-1, 1]) { const x = FX + s * (FB / 2 + 118), d = new Path2D(); d.roundRect(x - 92, FY - FH / 2 + 214, 184, FH - 200, 8); blatt(q, d, '#5E88E4', '#2C57BA', FY - FH / 2, FY + FH / 2, 30); for (let y = FY - FH / 2 + 250; y < FY + FH / 2 - 60; y += 58) { const l = new Path2D(); l.roundRect(x - 68, y, 136, 40, 4); blatt(q, l, '#3F6BCB', '#2A55B6', y, y + 40, 6, .5); } }
    blatt(q, bogen(FX, FY, FB + 74, FH + 74), '#C9DCFF', '#6C93E6', FY - FH / 2, FY + FH / 2, 34, .9); blatt(q, bogen(FX, FY, FB + 26, FH + 26), '#7FA3EE', '#3F6BCB', FY - FH / 2, FY + FH / 2, 14, .8);
    blatt(q, new Path2D(`M${FX - FB / 2 - 96} ${FY + FH / 2 + 6}h${FB + 192}v26c-40 34-90 4-130 26s-110-14-160 8-120-20-170 2-120-18-172 4-120-12-160-4-30-24-60-36Z`), '#F4F8FF', '#A9C3F7', FY + FH / 2, FY + FH / 2 + 80, 26, .95);
    q.globalCompositeOperation = 'destination-out'; q.shadowColor = 'transparent'; q.fillStyle = '#000'; q.fill(bogen(FX, FY, FB, FH)); });
  // Zimmer hinter dem Fenster: kalt und beleuchtet
  const zimmer = (an) => gemalt(FB + 40, FH + 40, (q, b, h) => { const v = q.createRadialGradient(b / 2, h * .5, 20, b / 2, h * .5, h * .72), c = an ? ['#FFDF9A', '#E9983A', '#7C3512'] : ['#17357F', '#0C2160', '#050F36']; v.addColorStop(0, c[0]); v.addColorStop(.48, c[1]); v.addColorStop(1, c[2]); q.fillStyle = v; q.fillRect(0, 0, b, h);
    const s = wuerfel(5); q.fillStyle = an ? 'rgba(255,248,214,.3)' : 'rgba(120,160,240,.13)'; for (let y = 60; y < h - 200; y += 74) for (let x = 40 + (y / 74 % 2 | 0) * 37; x < b; x += 74) { q.beginPath(); for (let i = 0; i < 8; i++) { const w = i / 8 * TAU, m = i % 2 ? 4 : 10; q.lineTo(x + Math.cos(w) * m, y + Math.sin(w) * m); } q.fill(); }
    void s; blatt(q, vieleck([[0, h - 150], [b, h - 150], [b, h], [0, h]]), an ? '#B4581F' : '#163584', an ? '#6E2E10' : '#0A1E5C', h - 150, h, 26, an ? .5 : .3); q.fillStyle = an ? 'rgba(255,220,150,.5)' : 'rgba(160,194,255,.28)'; q.fillRect(0, h - 150, b, 6); });
  const dunkel = zimmer(false), hell = zimmer(true), TISCH = FY + FH / 2 - 88;
  // Lok und Pilzlampe haben ihren eigenen Auftritt, die Flaschenlampe steckt auf einer Flasche, alles andere steht unter der Papierlaterne
  const auffl = cfg.id === 87, haengt = !pilz && !auffl, pb = lok ? 600 : pilz ? P.passt(330, 560) : auffl ? 262 : P.passt(FB * .8, FH * .54), ph = pb * P.v, fuss = auffl ? TISCH - 226 : TISCH + (lok ? 26 : 34), py = fuss - ph / 2;
  let hellig = 0, anz = 0; P.a.forEach((a, i) => { if (a > .6) { hellig += P.l[i]; anz++; } }); const zart = haengt && !lok ? 1 - .45 * clamp((hellig / anz - .5) / .3) : 1;
  const nachtbild = gemalt(pb, ph, (q, b) => { P.zeig(b / 2, q.canvas.height / 2, b, { ziel: q }); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(7,20,70,.8)'; q.fillRect(0, 0, 2000, 2000); });
  const flasche = gemalt(240, 420, (q) => { const d = new Path2D('M96 20h48v96c0 40 62 60 62 128v132q0 30-30 30H64q-30 0-30-30V244c0-68 62-88 62-128Z'); blatt(q, d, '#3E9C7D', '#165747', 20, 400, 22, .75); q.save(); q.clip(d); q.fillStyle = 'rgba(255,255,255,.17)'; q.fillRect(58, 200, 22, 180); q.fillStyle = 'rgba(4,30,30,.24)'; q.fillRect(150, 0, 90, 420); const e = new Path2D(); e.roundRect(40, 268, 160, 84, 4); q.restore(); blatt(q, e, '#FFF3D0', '#E8C988', 268, 352, 8, .8); q.fillStyle = '#165747'; q.beginPath(); q.moveTo(120, 286); q.bezierCurveTo(150, 306, 146, 336, 120, 338); q.bezierCurveTo(94, 336, 90, 306, 120, 286); q.fill(); });
  const laterne = gemalt(260, 420, (q) => { q.strokeStyle = '#5A2408'; q.lineWidth = 4; q.beginPath(); q.moveTo(130, 0); q.lineTo(130, 170); q.stroke(); const d = new Path2D(); d.ellipse(130, 270, 104, 92, 0, 0, TAU); blatt(q, d, '#FFF6D6', '#FFC667', 178, 362, 18, .9); q.save(); q.clip(d); for (let i = -4; i <= 4; i++) { q.strokeStyle = 'rgba(196,104,28,.5)'; q.lineWidth = 3; q.beginPath(); q.ellipse(130, 270, Math.abs(Math.sin(i / 5 * Math.PI / 2)) * 104, 92, 0, i < 0 ? Math.PI / 2 : -Math.PI / 2, i < 0 ? Math.PI * 1.5 : Math.PI / 2); q.stroke(); } q.restore(); for (const y of [172, 354]) { const k = new Path2D(); k.roundRect(96, y, 68, 16, 4); blatt(q, k, '#B4581F', '#6E2E10', y, y + 16, 5, .5); } });
  const flocken = Array.from({ length: 84 }, (_, i) => ({ x: r() * W, y: r() * H, s: i < 14 ? r.von(16, 26) : r.von(5, 12), v: r.von(70, 130) * (i < 14 ? 1.9 : 1), w: r.von(8, 30), p: r() * TAU }));
  const flocke = gemalt(32, 32, (q) => { const d = new Path2D(); d.arc(16, 15, 11, 0, TAU); blatt(q, d, '#fff', '#C9DCFF', 4, 28, 5, .9); });
  const korn = gemalt(W, H, (q) => { q.fillStyle = '#808080'; q.fillRect(0, 0, W, H); koernung(q, W, H, .34, 3, 256); q.lineWidth = 1.6; const s = wuerfel(9); for (let i = 0; i < 700; i++) { q.strokeStyle = s() < .5 ? 'rgba(255,255,255,.17)' : 'rgba(0,0,0,.2)'; const x = s() * W, y = s() * H, w = s() * TAU, l = s.von(14, 50); q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + Math.cos(w) * l, y + Math.sin(w) * l, x + Math.cos(w + .7) * l * 1.8, y + Math.sin(w + .7) * l * 1.8); q.stroke(); } });
  const bluete = glut(F, { staerke: .5, teiler: 8, weich: 6, nur: 'brightness(.62) contrast(2.6)' }), hin = z.eins - .75, an = z.eins + (lok ? 1.15 : .35);
  F.klang(0, 'zug', .8); F.klang(.1, 'wind', .3); F.klang(z.lage + .1, 'papier', .7); F.klang(z.lage + .5, 'schalter', .4); F.klang(hin, 'whoosh', .6); if (lok) F.klang(z.eins - .1, 'zug', .5); F.klang(an, lok ? 'glanz' : 'schalter', 1); F.klang(an + .08, 'schimmer', .8); cfg.fakten.slice(0, 3).forEach((_, i) => F.klang(z.zwei + .2 + i * .42, 'papier', .6)); F.klang(z.ende, 'papier', .6);

  /** Leuchtende Buchstaben, oben im freien Himmel. */
  const wort = (o, a, y0 = 276, f = HELL) => { if (a <= 0) return; o.zl.forEach((s, i) => { g.save(); g.shadowColor = `rgba(255,170,60,${.85 * a})`; g.shadowBlur = 34; F.text(s, 58, y0 + o.px * .8 + i * o.px * 1.02, o.px, { ...L, f, a }); g.restore(); }); };
  const hook = F.satz(cfg.hook, 134, 850, 290, L), lage = F.satz(cfg.lage, 118, 850, 220, L), da = F.satz(cfg.da, 108, 850, 200, L);
  const wellen = (t, a) => { // Pilzlampe: Wellen aus Licht an der Wand
    if (a <= 0) return; g.save(); g.globalCompositeOperation = 'lighter'; const h0 = (t * 46) % 360; const v = g.createRadialGradient(FX, py - ph * .4, 20, FX, py - ph * .4, 460); v.addColorStop(0, `hsla(${h0},95%,62%,${.85 * a})`); v.addColorStop(.6, `hsla(${h0 + 60},90%,46%,${.42 * a})`); v.addColorStop(1, 'transparent'); g.fillStyle = v; g.fillRect(FX - 400, FY - 440, 800, 880); g.lineWidth = 9; g.lineCap = 'round';
    for (let i = 0; i < 15; i++) { g.strokeStyle = `hsla(${h0 + i * 17},100%,72%,${(.2 + .3 * Math.abs(Math.sin(i * 1.9 + t))) * a})`; g.beginPath(); for (let n = 0; n <= 48; n++) { const k = n / 4, x = FX - 340 + k * 57, y = FY - 380 + i * 30 + 15 * Math.sin(k * .9 + i * 1.7 + t * 2.1) + 9 * Math.sin(k * 2.1 - t * 1.4 + i); if (n) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); } g.restore(); };
  const stube = (t) => { // alles hinter dem Fenster, in Endkoordinaten
    const p = E.aus(seg(t, an, an + .5)), flack = p * (t < an + .22 && Math.floor(t * 30) % 3 === 1 ? .5 : 1), rein = lok ? E.aus(seg(t, z.eins - .3, z.eins + 1.1)) : 1, x = FX + (1 - rein) * -760, tief = pilz ? .36 : zart;
    g.drawImage(dunkel, FX - FB / 2 - 20, FY - FH / 2 - 20); g.save(); g.globalAlpha = flack * tief; g.drawImage(hell, FX - FB / 2 - 20, FY - FH / 2 - 20); g.restore(); if (pilz) wellen(t, flack);
    const steht = () => { g.drawImage(flasche, FX - 120, TISCH - 330); if (flack > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const v = g.createLinearGradient(0, fuss - ph * .36, 0, TISCH + 60); v.addColorStop(0, `rgba(255,226,150,${.8 * flack})`); v.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = v; g.beginPath(); g.moveTo(FX - pb * .43, py + ph * .12); g.lineTo(FX + pb * .43, py + ph * .12); g.lineTo(FX + 330, TISCH + 60); g.lineTo(FX - 330, TISCH + 60); g.fill(); g.restore(); } };
    if (lok && rein < 1) for (let i = 0; i < 5; i++) g.drawImage(puff, x + 150 - i * 90, py - ph / 2 - 80 - i * 16 + 6 * Math.sin(t * 6 + i), 90 + i * 20, 72 + i * 16);
    g.save(); g.fillStyle = `rgba(30,8,0,${.18 + .25 * flack})`; g.beginPath(); g.ellipse(x, auffl ? TISCH + 66 : fuss - 8, pb * (auffl || pilz ? .34 : .5), 17, 0, 0, TAU); g.fill(); g.restore();
    const hoch = lok ? 4 * Math.abs(Math.sin(t * 13)) * (1 - rein) : 0; if (p < 1) g.drawImage(nachtbild, x - pb / 2, py - ph / 2 - hoch); if (p > 0) P.zeig(x, py - hoch, pb, { a: p }); if (auffl) steht();
    if (haengt) { g.save(); g.translate(FX, FY - FH / 2 - (lok ? 20 : 134)); g.rotate(.045 * Math.sin(t * 1.5)); g.globalAlpha = 1; if (p < 1) { g.save(); g.filter = 'brightness(.28) hue-rotate(190deg)'; g.drawImage(laterne, -130, -20); g.restore(); } g.globalAlpha = flack; g.drawImage(laterne, -130, -20); g.restore(); }
    if (flack > 0 && !pilz) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .42 * flack * zart; g.drawImage(warm, FX - 330, (auffl ? py + ph * .16 : FY - (lok ? 150 : 230)) - 330, 660, 660); g.restore(); }
  };
  const schnee = (t, a = 1) => { g.save(); g.globalAlpha = a; for (const f of flocken) { const y = (f.y + f.v * t) % (H + 60) - 30, x = ((f.x + Math.sin(t * .9 + f.p) * f.w - t * 26) % (W + 60) + W + 60) % (W + 60) - 30; g.drawImage(flocke, x - f.s / 2, y - f.s / 2, f.s, f.s); } g.restore(); };

  return (t) => {
    const cam = 150 * t, hoch = E.beide(seg(t, z.lage - .35, z.lage + .6)), nahe = E.beide(seg(t, hin, z.eins + .1)), s = lerp(1, 1 / DORF, nahe), ab = E.beide(seg(t, z.ende - .15, z.ende + .5));
    if (nahe < 1) {
      g.drawImage(himmel, 0, 0); g.drawImage(mond, 660 - cam * .05, 470 - hoch * 60 * -1); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .34; g.drawImage(warm, 660 - cam * .05 - 170, 470 + hoch * 60 - 170, 640, 640); g.restore();
      g.drawImage(weit, -40 - cam * .16, 130 - hoch * 130); g.drawImage(nah, -40 - cam * .4, 260 - hoch * 210); const dy = -300 * hoch, bx = -20 - cam;
      for (let i = 0; i < 9; i++) { const alt = ((t + .9 + i * .33) % 2.97), x0 = 690 + (t - alt) * 330 - cam - alt * 26, kk = .35 + alt * .42, a = 1 - alt / 2.97; if (a > 0) { g.save(); g.globalAlpha = Math.min(1, a * 1.7) * (1 - hoch); g.drawImage(puff, x0 - 100 * kk - 96, GLEIS - 300 - alt * 66 + dy - 60 * kk, 200 * kk, 160 * kk); g.restore(); } }
      for (let k = 0; k < 2; k++) g.drawImage(bruecke, (bx % 1800) + k * 1800 - (bx > 0 ? 1800 : 0), GLEIS - 40 + dy); zug(690 + t * 330 - cam, GLEIS + dy - 8, t, 5); g.drawImage(vorn, -120 - cam * 1.5 + (cam > 900 ? 0 : 0), 1330 + hoch * 500);
      if (hoch > 0) { const oy = (1 - hoch) * 1250; g.save(); g.translate(lerp(0, FX - MX * s, nahe > 0 ? 1 : 0), oy + (nahe > 0 ? lerp(MY, FY, nahe) - MY * s : 0)); g.scale(s, s); g.save(); g.translate(MX, MY); g.scale(DORF, DORF); g.translate(-FX, -FY); g.save(); g.clip(bogen(FX, FY, FB + 30, FH + 30)); stube(t); g.restore(); g.restore(); g.drawImage(dorf, 0, 0); g.restore(); }
    }
    if (nahe > .55) { const a = seg(nahe, .55, .9), k = s * DORF, e = lerp(1, .7, ab), my = lerp(FY, 640, ab); g.save(); g.globalAlpha = a; g.translate(FX, my); g.scale(k * e, k * e); g.translate(-FX, -FY); g.save(); g.clip(bogen(FX, FY, FB + 8, FH + 8)); stube(t); g.restore(); g.drawImage(wand, FX - 750, -420); g.restore(); }
    if (ab > 0) { const v = g.createLinearGradient(0, 960, 0, 1200); v.addColorStop(0, 'rgba(5,15,51,0)'); v.addColorStop(1, `rgba(5,15,51,${.9 * ab})`); g.fillStyle = v; g.fillRect(0, 960, W, H - 960); }
    schnee(t); g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = .45; g.drawImage(korn, 0, 0); g.restore();
    if (t < z.lage) wort(hook, 1 - seg(t, z.lage - .15, z.lage)); else if (t < hin + .2) wort(lage, E.aus(seg(t, z.lage, z.lage + .25)) * (1 - seg(t, hin, hin + .2))); else if (t >= z.eins + .2 && t < z.ende) wort(da, E.aus(seg(t, z.eins + .2, z.eins + .5)) * (1 - seg(t, z.ende - .2, z.ende - .05)));
    cfg.fakten.slice(0, 3).forEach((f, i) => { const ab2 = z.zwei + .2 + i * .42, q = E.rueck(seg(t, ab2, ab2 + .3)); if (seg(t, ab2, ab2 + .3) <= 0 || t >= z.ende - .05) return; const px = F.passend(f, 46, 760, N), b = F.breite(f, px, N) + 56, y = 1350 + i * 63; g.save(); g.translate(58, y); g.scale(q, 1); const d = new Path2D(); d.roundRect(0, 0, b, 55, 8); g.shadowColor = 'rgba(0,4,26,.8)'; g.shadowBlur = 14; g.fillStyle = WARM; g.fill(d); g.shadowColor = 'transparent'; g.strokeStyle = HELL; g.lineWidth = 4; g.stroke(d); if (q > .5) F.text(f, 28, 27.5 + px * .35, px, { ...N, f: '#0A1E5C' }); g.restore(); });
    if (t >= z.ende) F.tafel(t, { ab: z.ende + .2, x: 58, y: 1160, u: 1506, name: { ...L, px: 72, f: HELL }, preis: { ...L, px: 188, f: WARM }, knopf: { ...N, px: 52, bg: WARM, f: '#0A1E5C', r: 10, h: 100 }, versand: { ...N, px: 40, f: '#DCE8FF' } });
    bluete(); F.kennung({ ...N, px: 32, r: 8, voll: [HELL, '#0A1E5C'], leer: ['#0A1E5C', HELL, HELL], linie: 3 });
  };
}
