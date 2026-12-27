// Plakate im Siebdruck: vier Orte, vier Helfer. Jede Farbe wird einzeln mit dem Rakel über das Blatt gezogen. Vorneweg fährt ein Auto durchs Land oder läuft eine Katze durchs Haus.

import { W, H, E, seg, clamp, lerp, TAU, gemalt, wuerfel } from '../film.js';
import { papier } from '../bild.js';
import { produkt } from '../produkt.js';

const INK = '#1B2440', CREME = '#F8EBCB';

/** Orte: Farben der Reihe nach, jede eine eigene Lage. (0, 0) links oben, Straße oder Fußboden ab y 1240. In der Mitte klebt das Produkt, erzählt wird links und rechts davon. */
const ORTE = {
  stadt: { name: 'STADT', himmel: '#F2B84B', vorn: '#2F8F8A', wagen: '#D9412F', lagen: (r) => [
    ['#F7D98C', (q) => { q.arc(720, 560, 210, 0, TAU); q.fill(); }],
    ['#2F8F8A', (q) => { for (let i = 0; i < 9; i++) { const b = r.von(90, 170), h = r.von(330, 640); q.fillRect(i * 124 - 40, 1240 - h, b, h); } q.beginPath(); q.moveTo(470, 640); q.lineTo(500, 380); q.lineTo(530, 640); q.fill(); q.fillRect(440, 640, 120, 600); }],
    ['#D9412F', (q) => { for (let i = 0; i < 7; i++) { const b = r.von(110, 180), h = r.von(170, 360); q.fillRect(i * 165 - 60, 1240 - h, b, h); q.beginPath(); q.moveTo(i * 165 - 72, 1240 - h); q.lineTo(i * 165 - 60 + b / 2, 1240 - h - 64); q.lineTo(i * 165 - 48 + b, 1240 - h); q.fill(); } }],
    [CREME, (q) => { const f = wuerfel(6); for (let j = 0; j < 17; j++) for (let i = 0; i < 24; i++) if (f() < .36) q.fillRect(i * 46 + 10, 680 + j * 34, 17, 20); }]] },
  berge: { name: 'BERGE', himmel: '#7EC4D0', vorn: '#2E6B4F', wagen: '#E0522D', lagen: () => [
    [CREME, (q) => { q.arc(260, 560, 120, 0, TAU); q.fill(); for (let i = 0; i < 5; i++) q.fillRect(560 + (i % 2) * 90, 470 + i * 30, 330 - i * 26, 13); }],
    ['#3F6FA8', (q) => { q.moveTo(-40, 1240); q.lineTo(250, 700); q.lineTo(410, 930); q.lineTo(690, 520); q.lineTo(1130, 1240); q.fill(); }],
    [CREME, (q) => { for (const l of [[[690, 520], [610, 637], [660, 690], [694, 640], [736, 720], [782, 670]], [[250, 700], [196, 800], [236, 850], [262, 800], [312, 850], [330, 815]]]) { q.moveTo(...l[0]); l.slice(1).forEach((p) => q.lineTo(...p)); q.closePath(); } q.fill(); }],
    ['#2E6B4F', (q) => { q.moveTo(-40, 1240); q.lineTo(-40, 1070); q.quadraticCurveTo(260, 960, 560, 1080); q.quadraticCurveTo(820, 1180, 1120, 1040); q.lineTo(1120, 1240); q.fill(); for (let i = 0; i < 15; i++) { const x = i * 78 - 20, y = 1100 + 40 * Math.sin(i * 1.7), h = 130 + 44 * Math.sin(i * 2.9); q.beginPath(); for (let k = 0; k < 3; k++) { q.moveTo(x - 44 + k * 9, y - k * h * .27); q.lineTo(x, y - h * .5 - k * h * .27); q.lineTo(x + 44 - k * 9, y - k * h * .27); } q.fill(); } }]] },
  winter: { name: 'WINTER', himmel: '#2C4A7C', vorn: '#F4F1E4', wagen: '#E9A23B', dunkel: true, lagen: (r) => [
    [CREME, (q) => { q.arc(850, 450, 92, 0, TAU); q.fill(); }],
    ['#5F8BC0', (q) => { q.moveTo(-40, 1240); q.lineTo(-40, 940); q.quadraticCurveTo(240, 760, 520, 930); q.quadraticCurveTo(800, 1060, 1120, 850); q.lineTo(1120, 1240); q.fill(); }],
    ['#F4F1E4', (q) => { q.moveTo(-40, 1240); q.lineTo(-40, 1080); q.quadraticCurveTo(330, 940, 640, 1090); q.quadraticCurveTo(860, 1180, 1120, 1070); q.lineTo(1120, 1240); q.fill(); for (let i = 0; i < 90; i++) { q.beginPath(); q.arc(r() * W, r() * 1150, r.von(4, 11), 0, TAU); q.fill(); } }],
    ['#1E3A34', (q) => { for (const [x, y, s] of [[150, 1130, 1.5], [310, 1100, 1], [860, 1130, 1.3], [985, 1100, .9]]) { q.beginPath(); for (let k = 0; k < 3; k++) { q.moveTo(x - (70 - k * 16) * s, y - k * 58 * s); q.lineTo(x, y - (110 + k * 58) * s); q.lineTo(x + (70 - k * 16) * s, y - k * 58 * s); } q.fill(); q.fillRect(x - 8 * s, y, 16 * s, 40 * s); } }]] },
  kueste: { name: 'KÜSTE', himmel: '#F6D58B', vorn: '#E3A75E', wagen: '#1F7A8C', lagen: () => [
    ['#EE7B4C', (q) => { q.arc(300, 860, 230, Math.PI, TAU); q.fill(); for (let i = 0; i < 4; i++) q.fillRect(-20, 470 + i * 62, 1120, 16 - i * 3); }],
    ['#1F7A8C', (q) => { q.fillRect(-40, 860, 1160, 390); }],
    [CREME, (q) => { for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) { const x = i * 210 + (j % 2) * 100 - 60, y = 920 + j * 42; q.moveTo(x, y); q.quadraticCurveTo(x + 40, y - 22, x + 80, y); q.quadraticCurveTo(x + 40, y - 10, x, y); } q.fill(); q.beginPath(); q.moveTo(700, 1130); q.lineTo(728, 560); q.lineTo(832, 560); q.lineTo(860, 1130); q.fill(); q.fillRect(712, 500, 136, 24); }],
    ['#C7382E', (q) => { for (const [y, h] of [[620, 90], [800, 96], [990, 100]]) { const a = (v) => (v - 560) / 570 * 28; q.beginPath(); q.moveTo(728 - a(y), y); q.lineTo(832 + a(y), y); q.lineTo(832 + a(y + h), y + h); q.lineTo(728 - a(y + h), y + h); q.fill(); } q.fillRect(742, 440, 76, 62); q.beginPath(); q.moveTo(726, 442); q.lineTo(780, 392); q.lineTo(834, 442); q.fill(); q.beginPath(); q.moveTo(560, 1250); q.quadraticCurveTo(760, 1090, 1120, 1130); q.lineTo(1120, 1250); q.fill(); }]] },
  see: { name: 'AM SEE', himmel: '#F0A58F', vorn: '#6C5B9C', wagen: '#F4C542', dunkel: true, lagen: () => [
    ['#F7D9A0', (q) => { q.arc(520, 900, 250, Math.PI, TAU); q.fill(); }],
    ['#6C5B9C', (q) => { q.moveTo(-40, 910); q.lineTo(180, 690); q.lineTo(330, 800); q.lineTo(560, 640); q.lineTo(800, 830); q.lineTo(960, 720); q.lineTo(1120, 860); q.lineTo(1120, 910); q.fill(); }],
    ['#2C6E91', (q) => { q.fillRect(-40, 905, 1160, 345); }],
    [CREME, (q) => { for (let i = 0; i < 9; i++) q.fillRect(520 - (150 - i * 13) + (i % 2 ? 26 : -20), 940 + i * 30, 300 - i * 26, 10); q.beginPath(); q.moveTo(196, 1010); q.lineTo(196, 760); q.lineTo(330, 1010); q.fill(); q.beginPath(); q.moveTo(180, 1010); q.lineTo(180, 800); q.lineTo(100, 1010); q.fill(); }]] },
  nacht: { name: 'BEI NACHT', himmel: '#1E2A52', vorn: '#3E4E8C', wagen: '#D9412F', lagen: (r) => [
    ['#F6D98A', (q) => { q.arc(730, 560, 130, 0, TAU); q.fill(); for (let i = 0; i < 60; i++) { q.beginPath(); q.arc(r() * W, r() * 900, r.von(2.5, 6), 0, TAU); q.fill(); } }],
    ['#3E4E8C', (q) => { q.moveTo(-40, 1240); q.lineTo(-40, 1000); q.lineTo(200, 800); q.lineTo(420, 980); q.lineTo(640, 760); q.lineTo(900, 1000); q.lineTo(1120, 860); q.lineTo(1120, 1240); q.fill(); }],
    ['#0E1734', (q) => { for (let i = 0; i < 13; i++) { const x = i * 92 - 20, h = 210 + 70 * Math.sin(i * 2.3); q.beginPath(); for (let k = 0; k < 4; k++) { q.moveTo(x - 60 + k * 11, 1240 - k * h * .24); q.lineTo(x, 1240 - h * .46 - k * h * .24); q.lineTo(x + 60 - k * 11, 1240 - k * h * .24); } q.fill(); } }],
    ['#EE8A3C', (q) => { q.moveTo(120, 1240); q.lineTo(260, 1040); q.lineTo(400, 1240); q.fill(); }], ['#F6D98A', (q) => { q.moveTo(222, 1240); q.lineTo(260, 1090); q.lineTo(298, 1240); q.fill(); }]] },
  kueche: { name: 'KÜCHE', himmel: '#F2B84B', vorn: '#D9412F', wagen: '#2F8F8A', lagen: () => [
    [CREME, (q) => { for (let j = 0; j < 6; j++) for (let i = 0; i < 11; i++) q.fillRect(i * 104 - 30, 650 + j * 60, 96, 52); }],
    ['#2F8F8A', (q) => { q.fillRect(-40, 1010, 1160, 230); q.fillRect(-40, 610, 330, 24); q.fillRect(890, 610, 240, 24); for (const x of [30, 118, 206]) q.fillRect(x, 530, 62, 80); }],
    ['#D9412F', (q) => { q.fillRect(44, 890, 210, 108); q.fillRect(18, 918, 262, 20); q.arc(149, 888, 88, Math.PI, TAU); q.fill(); q.fillRect(-40, 996, 1160, 16); q.fillRect(966, 634, 10, 60); q.beginPath(); q.moveTo(916, 790); q.quadraticCurveTo(922, 694, 971, 690); q.quadraticCurveTo(1020, 694, 1026, 790); q.fill(); }],
    [CREME, (q) => { for (const x of [100, 176]) { q.moveTo(x, 780); q.quadraticCurveTo(x - 34, 740, x, 706); q.quadraticCurveTo(x + 30, 676, x + 4, 646); q.lineTo(x + 18, 646); q.quadraticCurveTo(x + 52, 680, x + 16, 714); q.quadraticCurveTo(x - 14, 742, x + 14, 780); } q.fill(); for (let i = 0; i < 6; i++) q.fillRect(40 + i * 184, 1064, 84, 12); }]] },
  bad: { name: 'BAD', himmel: '#8FD0CF', vorn: '#1F7A8C', wagen: '#EE7B4C', lagen: () => [
    ['#F8EBCB', (q) => { for (let j = 0; j < 7; j++) for (let i = 0; i < 12; i++) if ((i + j) % 2) q.fillRect(i * 96 - 40, 580 + j * 96, 92, 92); }],
    ['#1F7A8C', (q) => { q.fillRect(-40, 1000, 400, 34); q.moveTo(-40, 1034); q.lineTo(330, 1034); q.quadraticCurveTo(320, 1200, 230, 1210); q.lineTo(-40, 1210); q.fill(); q.fillRect(930, 560, 190, 330); q.fillRect(150, 700, 22, 300); q.fillRect(60, 690, 112, 22); }],
    ['#EE7B4C', (q) => { q.beginPath(); q.ellipse(86, 730, 58, 22, 0, 0, TAU); q.fill(); q.fillRect(900, 930, 200, 22); q.fillRect(940, 952, 62, 150); q.fillRect(1022, 952, 50, 110); q.beginPath(); q.arc(250, 960, 44, Math.PI, TAU); q.fill(); q.beginPath(); q.arc(214, 930, 26, 0, TAU); q.fill(); }],
    [CREME, (q) => { q.fillRect(956, 586, 140, 278); for (let i = 0; i < 26; i++) { q.beginPath(); q.arc(-10 + (i * 53) % 330, 990 - (i * 37) % 60 - (i % 4 === 0 ? 90 : 0), 16 + (i * 7) % 20, 0, TAU); q.fill(); } for (let i = 0; i < 12; i++) { q.fillRect(40 + (i * 29) % 100, 770 + (i * 47) % 200, 6, 26); } }]] },
  wohnen: { name: 'WOHNZIMMER', himmel: '#EFA08A', vorn: '#6B4A7E', wagen: '#F4C542', dunkel: true, lagen: () => [
    [CREME, (q) => { for (let i = 0; i < 12; i++) q.fillRect(i * 96 - 20, 570, 14, 700); }],
    ['#2F6F8F', (q) => { q.roundRect(-160, 940, 520, 260, 70); q.fill(); q.beginPath(); q.roundRect(870, 900, 330, 300, 60); q.fill(); q.fillRect(40, 610, 200, 230); }],
    ['#F4C542', (q) => { q.fillRect(60, 630, 160, 190); q.beginPath(); q.moveTo(900, 660); q.lineTo(1080, 660); q.lineTo(1040, 540); q.lineTo(940, 540); q.fill(); q.beginPath(); q.roundRect(110, 1010, 150, 120, 26); q.fill(); }],
    ['#6B4A7E', (q) => { q.fillRect(984, 660, 14, 300); q.fillRect(-40, 1200, 420, 40); q.fillRect(860, 1200, 300, 40); q.beginPath(); q.moveTo(60, 820); q.lineTo(118, 716); q.lineTo(150, 768); q.lineTo(178, 730); q.lineTo(220, 820); q.fill(); q.beginPath(); q.arc(182, 676, 20, 0, TAU); q.fill(); }]] },
  schlafen: { name: 'BETT', himmel: '#2B3A6B', vorn: '#8A6FB0', wagen: '#F6D98A', dunkel: true, lagen: (r) => [
    ['#F6D98A', (q) => { q.arc(920, 520, 96, 0, TAU); q.fill(); for (let i = 0; i < 34; i++) { q.beginPath(); q.arc(r() * W, r.von(230, 900), r.von(3, 7), 0, TAU); q.fill(); } }],
    ['#4B5A9A', (q) => { q.fillRect(-40, 860, 200, 380); q.fillRect(-40, 580, 24, 300); q.beginPath(); q.arc(940, 1240, 260, Math.PI, TAU); q.fill(); }],
    [CREME, (q) => { q.roundRect(-60, 960, 330, 120, 50); q.fill(); q.beginPath(); q.moveTo(-40, 1070); q.lineTo(1120, 1070); q.lineTo(1120, 1240); q.lineTo(-40, 1240); q.fill(); }],
    ['#8A6FB0', (q) => { q.moveTo(180, 1240); q.quadraticCurveTo(230, 1010, 420, 1110); q.quadraticCurveTo(620, 1200, 800, 1090); q.quadraticCurveTo(960, 1020, 1120, 1120); q.lineTo(1120, 1240); q.fill(); for (const [x, y, s] of [[60, 890, 60], [128, 800, 44], [176, 726, 32]]) { q.fillRect(x, y, s, s * .2); q.fillRect(x, y + s * .8, s, s * .2); q.beginPath(); q.moveTo(x + s * .7, y + s * .1); q.lineTo(x + s, y + s * .1); q.lineTo(x + s * .3, y + s * .9); q.lineTo(x, y + s * .9); q.fill(); } }]] },
  garten: { name: 'GARTEN', himmel: '#8CCBE0', vorn: '#4F8A3C', wagen: '#EE7B4C', lagen: () => [
    ['#F6D25A', (q) => { q.arc(900, 560, 130, 0, TAU); q.fill(); for (let i = 0; i < 16; i++) { const w = i / 16 * TAU; q.beginPath(); q.moveTo(900 + Math.cos(w - .07) * 158, 560 + Math.sin(w - .07) * 158); q.lineTo(900 + Math.cos(w) * 214, 560 + Math.sin(w) * 214); q.lineTo(900 + Math.cos(w + .07) * 158, 560 + Math.sin(w + .07) * 158); q.fill(); } }],
    ['#4F8A3C', (q) => { q.moveTo(-40, 1240); q.lineTo(-40, 960); for (let i = 0; i < 9; i++) q.quadraticCurveTo(20 + i * 130, 860 + (i % 2) * 50, 90 + i * 130, 980); q.lineTo(1120, 1240); q.fill(); for (const [x, h] of [[70, 430], [190, 340], [980, 380]]) { q.fillRect(x, 1240 - h, 14, h); q.beginPath(); q.ellipse(x + 46, 1240 - h * .55, 44, 17, -.6, 0, TAU); q.fill(); q.beginPath(); q.ellipse(x - 32, 1240 - h * .4, 44, 17, .6, 0, TAU); q.fill(); } }],
    ['#D9412F', (q) => { for (const [x, y, a] of [[77, 800, 72], [197, 890, 56], [987, 850, 64]]) for (let k = 0; k < 8; k++) { const w = k / 8 * TAU; q.beginPath(); q.ellipse(x + Math.cos(w) * a * .74, y + Math.sin(w) * a * .74, a * .42, a * .26, w, 0, TAU); q.fill(); } }],
    [CREME, (q) => { for (const [x, y, a] of [[77, 800, 30], [197, 890, 24], [987, 850, 27]]) { q.beginPath(); q.arc(x, y, a, 0, TAU); q.fill(); } for (let i = 0; i < 12; i++) { const x = i * 98 - 30; q.beginPath(); q.moveTo(x, 1240); q.lineTo(x, 1090); q.lineTo(x + 32, 1052); q.lineTo(x + 64, 1090); q.lineTo(x + 64, 1240); q.fill(); } q.fillRect(-40, 1124, 1160, 22); q.fillRect(-40, 1188, 1160, 22); }]] },
  garage: { name: 'GARAGE', himmel: '#E9A23B', vorn: '#3E4E5E', wagen: '#D9412F', lagen: () => [
    [CREME, (q) => { q.fillRect(-40, 610, 330, 430); q.fillRect(900, 610, 220, 430); }],
    ['#3E4E5E', (q) => { q.fillRect(-40, 1060, 420, 34); q.fillRect(0, 1094, 34, 146); q.fillRect(280, 1094, 34, 146); for (const [x, y] of [[960, 1160], [960, 1010]]) { q.beginPath(); q.ellipse(1000, y, 130, 72, 0, 0, TAU); q.fill(); } q.save(); q.translate(92, 780); q.rotate(-.3); q.fillRect(-13, -30, 26, 230); q.beginPath(); q.arc(0, -56, 46, .4 - Math.PI / 2, 2.2 * Math.PI - .9); q.lineTo(0, -56); q.fill(); q.restore(); }],
    ['#D9412F', (q) => { q.fillRect(160, 930, 170, 130); q.fillRect(200, 900, 90, 12); q.fillRect(200, 900, 12, 34); q.fillRect(278, 900, 12, 34); q.fillRect(196, 660, 26, 150); q.fillRect(202, 806, 14, 60); }],
    [CREME, (q) => { q.fillRect(160, 978, 170, 14); for (const y of [1160, 1010]) { q.beginPath(); q.ellipse(1000, y, 62, 32, 0, 0, TAU); q.fill(); } }]] },
  schreibtisch: { name: 'BÜRO', himmel: '#7FB7A3', vorn: '#C46A3A', wagen: '#1F4E79', lagen: () => [
    [CREME, (q) => { q.fillRect(-40, 590, 330, 330); q.fillRect(900, 590, 220, 330); }],
    ['#1F4E79', (q) => { const h = [120, 210, 90, 170, 250, 130, 200]; for (let i = 0; i < 7; i++) { q.fillRect(-30 + i * 46, 920 - h[i], 42, h[i]); q.fillRect(906 + i * 46, 920 - h[6 - i], 42, h[6 - i]); } q.fillRect(-40, 1060, 1160, 26); q.fillRect(40, 1086, 24, 160); q.fillRect(1000, 1086, 24, 160); }],
    ['#F2B84B', (q) => { q.save(); q.translate(120, 1056); q.fillRect(-60, -16, 120, 16); q.rotate(-.35); q.fillRect(-7, -190, 14, 190); q.translate(0, -190); q.rotate(1.25); q.fillRect(-7, -130, 14, 130); q.translate(0, -130); q.beginPath(); q.moveTo(-26, 10); q.lineTo(26, 10); q.lineTo(62, -76); q.lineTo(-62, -76); q.fill(); q.restore(); q.fillRect(944, 990, 80, 70); }],
    ['#C46A3A', (q) => { for (let i = 0; i < 5; i++) q.fillRect(210 + (i % 2) * 10, 1036 - i * 24, 130, 18); q.beginPath(); q.ellipse(984, 950, 20, 52, 0, 0, TAU); q.fill(); q.beginPath(); q.ellipse(950, 966, 18, 44, -.6, 0, TAU); q.fill(); q.beginPath(); q.ellipse(1018, 966, 18, 44, .6, 0, TAU); q.fill(); }]] },
  unterwegs: { name: 'BAHNHOF', himmel: '#F2C55C', vorn: '#5B6C8F', wagen: '#C7382E', lagen: () => [
    [CREME, (q) => { for (let i = 0; i < 5; i++) { q.beginPath(); q.ellipse(80 + i * 250, 640 + (i % 2) * 80, 110, 26, 0, 0, TAU); q.ellipse(130 + i * 250, 616 + (i % 2) * 80, 60, 28, 0, 0, TAU); q.fill(); } }],
    ['#2F6F8F', (q) => { q.moveTo(-40, 1240); q.lineTo(-40, 900); q.lineTo(160, 760); q.lineTo(330, 880); q.lineTo(560, 740); q.lineTo(860, 900); q.lineTo(1000, 800); q.lineTo(1120, 880); q.lineTo(1120, 1240); q.fill(); }],
    ['#C7382E', (q) => { q.roundRect(-160, 960, 480, 210, 40); q.fill(); q.beginPath(); q.roundRect(860, 960, 420, 210, 40); q.fill(); q.beginPath(); q.arc(970, 700, 66, 0, TAU); q.fill(); }],
    [CREME, (q) => { for (const x of [-20, 90, 200]) { q.beginPath(); q.roundRect(x, 1000, 84, 74, 12); q.fill(); } for (const x of [890, 1000]) { q.beginPath(); q.roundRect(x, 1000, 84, 74, 12); q.fill(); } q.beginPath(); q.arc(970, 700, 48, 0, TAU); q.fill(); q.fillRect(-40, 1110, 1160, 12); }],
    ['#1B2440', (q) => { q.fillRect(966, 662, 8, 42); q.fillRect(966, 698, 30, 8); q.fillRect(964, 766, 12, 200); q.fillRect(-40, 1196, 1160, 12); for (let i = 0; i < 14; i++) q.fillRect(i * 84 - 30, 1208, 40, 32); }]] },
  sport: { name: 'TURNHALLE', himmel: '#F0A04B', vorn: '#B5532E', wagen: '#1F7A8C', lagen: () => [
    [CREME, (q) => { for (let i = 0; i < 6; i++) { q.fillRect(-40, 600 + i * 74, 330, 22); q.fillRect(900, 600 + i * 74, 220, 22); } }],
    ['#1F7A8C', (q) => { for (const x of [-10, 256, 906, 1060]) q.fillRect(x, 560, 24, 520); q.beginPath(); q.arc(140, 1160, 92, 0, TAU); q.fill(); }],
    ['#D9412F', (q) => { q.fillRect(900, 1150, 200, 24); for (const x of [890, 928, 1066, 1100]) { q.beginPath(); q.roundRect(x, 1096, 28, 132, 9); q.fill(); } q.save(); q.beginPath(); q.arc(140, 1160, 92, 0, TAU); q.clip(); q.fillRect(40, 1144, 200, 22); q.restore(); }],
    [CREME, (q) => { q.fillRect(-40, 1226, 1160, 8); q.beginPath(); q.arc(110, 1128, 18, 0, TAU); q.fill(); }]] }
};

export async function baue(F) {
  await F.schriften({ Plakat: 'anton-400', Text: ['oswald-600', '600'] });
  const { cfg, g, z } = F, katze = cfg.laeufer === 'katze', B = F.schlag, bogen = papier('#F3E8CF', { staerke: .3 }), PL = { s: 'Plakat', g: 400 }, TX = { s: 'Text', g: 600 };
  const Ps = await Promise.all(cfg.halte.map((h) => produkt(F, h.foto))), rauh = gemalt(540, 960, (q) => { const d = q.createImageData(540, 960), w = wuerfel(8); for (let i = 3; i < d.data.length; i += 4) d.data[i] = w() < .035 ? 150 : 0; q.putImageData(d, 0, 0); });
  // Jede Lage als eigenes Bild mit rauem Druck
  const blaetter = cfg.halte.map((h, n) => { const o = ORTE[h.ort], lage = (f, tu) => gemalt(W, H, (q) => { if (h.wieder) q.filter = `hue-rotate(${h.wieder * 130}deg)`; q.fillStyle = f; q.beginPath(); tu(q); q.globalCompositeOperation = 'destination-out'; q.imageSmoothingEnabled = false; q.filter = 'none'; q.drawImage(rauh, 0, 0, W, H); }); return { ...h, o, name: h.name || o.name, ab: z[`halt${n}`], bis: z[`halt${n + 1}`] ?? z.ende, lagen: [lage(o.himmel, (q) => q.fillRect(0, 0, W, H)), ...o.lagen(wuerfel(n + 11)).map(([f, tu]) => lage(f, tu)), lage(INK, (q) => { if (katze) { q.fillRect(0, 1236, W, 18); q.fillStyle = o.vorn; q.fillRect(0, 1254, W, H); q.fillStyle = 'rgba(0,0,0,.16)'; for (let i = 0; i < 5; i++) q.fillRect(0, 1254 + i * i * 34 + i * 40, W, 6); } else { q.fillRect(0, 1238, W, 150); q.fillStyle = o.vorn; q.fillRect(0, 1388, W, H); } })] }; });
  const auto = (x, y, s, farbe, dreh, ladung) => { // Kombi von der Seite, drei Farben
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = 'rgba(10,14,30,.35)'; g.beginPath(); g.ellipse(0, 4, 250, 16, 0, 0, TAU); g.fill();
    g.fillStyle = farbe; g.fill(new Path2D('M-236 -44C-244 -92 -232 -120 -198 -126L-150 -132C-122 -190 -92 -206 -30 -208H56C96 -206 124 -178 150 -132C206 -126 238 -112 242 -70L240 -40Q238 -30 224 -30H-222Q-234 -30 -236 -44Z'));
    g.fillStyle = CREME; g.fill(new Path2D('M-122 -134C-104 -174 -84 -188 -42 -189V-134ZM-24 -189H50C80 -188 98 -168 116 -134H-24Z')); g.fillRect(-236, -84, 476, 7); g.fillStyle = '#F6D98A'; g.beginPath(); g.ellipse(226, -92, 12, 16, 0, 0, TAU); g.fill(); g.fillStyle = '#C7382E'; g.fillRect(-240, -106, 12, 26);
    if (ladung) { g.fillStyle = INK; g.fillRect(-96, -218, 146, 8); g.fillStyle = '#8A5A33'; g.fillRect(-80, -262, 74, 44); g.fillStyle = '#2F8F8A'; g.fillRect(-2, -248, 46, 30); g.strokeStyle = CREME; g.lineWidth = 4; g.strokeRect(-80, -262, 74, 44); }
    for (const q of [-142, 146]) { g.fillStyle = INK; g.beginPath(); g.arc(q, -34, 44, 0, TAU); g.fill(); g.fillStyle = CREME; g.beginPath(); g.arc(q, -34, 21, 0, TAU); g.fill(); g.save(); g.translate(q, -34); g.rotate(dreh); g.fillStyle = INK; for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.fillRect(-3, -21, 6, 14); } g.restore(); }
    g.restore();
  };
  const tier = (x, y, s, farbe, t) => { // Laufende Katze; die Beine schwingen paarweise
    const l = Math.sin(t * 13), k = Math.cos(t * 13), Q = (b, ...p) => { g.lineWidth = b; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(...p.slice(2)); g.stroke(); };
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = 'rgba(10,14,30,.3)'; g.beginPath(); g.ellipse(0, 4, 190, 14, 0, 0, TAU); g.fill(); g.translate(0, -12 * Math.abs(k)); g.lineCap = 'round';
    for (const [x0, a, c] of [[-84, -l, INK], [96, l, INK], [-104, l, farbe], [76, -l, farbe]]) { g.strokeStyle = c; Q(30, x0, -84, x0 + 14 * a, -46, x0 + 66 * a, -10 - 16 * Math.max(0, a * k)); }
    g.strokeStyle = farbe; Q(24, -118, -118, -206, -120 + 16 * l, -214, -206 + 26 * k); g.fillStyle = farbe; g.beginPath(); g.ellipse(-6, -106, 136, 50, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(146, -152, 56, 48, 0, 0, TAU); g.fill();
    for (const q of [112, 158]) { g.beginPath(); g.moveTo(q - 14, -182); g.lineTo(q + 4, -236); g.lineTo(q + 32, -188); g.fill(); }
    g.fillStyle = CREME; g.beginPath(); g.ellipse(166, -160, 13, 15, 0, 0, TAU); g.fill(); g.fillStyle = INK; g.beginPath(); g.ellipse(170, -160, 6, 11, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(200, -146, 7, 0, TAU); g.fill();
    g.strokeStyle = CREME; g.lineWidth = 13; g.beginPath(); g.moveTo(104, -118); g.quadraticCurveTo(118, -104, 138, -106); g.stroke(); for (const q of [-62, -20, 22]) { g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.moveTo(q, -154); g.lineTo(q + 6, -124); g.stroke(); } g.restore();
  };
  F.klang(0, 'stempel', .5); blaetter.forEach((b) => { F.klang(b.ab - .12, 'papier', .6); for (let i = 0; i < 4; i++) F.klang(b.ab + .06 + i * B / 2, 'wisch', .45); F.klang(b.ab + 2 * B, 'stempel', .8); }); F.klang(z.ende - .1, 'papier', .6); F.klang(z.ende + .5, 'plopp', .6);

  const blatt = (b, t) => { // Ein Plakat; t in Sekunden seit seinem Auftritt
    g.drawImage(bogen, 0, 0, W, H);
    b.lagen.forEach((l, i) => { const p = E.beide(clamp((t + .1 - i * B * .42) / .34)); if (p <= 0) return; const dx = [0, 4, -3, 3, -4, 2][i] || 0; g.save(); g.beginPath(); g.rect(0, 0, W, H * p); g.clip(); g.drawImage(l, dx, dx * .6); if (p < 1) { g.fillStyle = b.o.himmel; g.fillRect(0, H * p - 16, W, 16); g.fillStyle = '#3A2B20'; g.fillRect(0, H * p - 6, W, 26); } g.restore(); });
    const da = E.wucht(clamp((t - 1.5 * B) / .6)), x = lerp(-320, 330, da) + t * 14;
    if (katze) { tier(x - 40, 1380, .92, b.o.wagen, t); return; }
    g.fillStyle = CREME; for (let i = 0; i < 8; i++) g.fillRect(((i * 170 - t * 420) % 1360 + 1360) % 1360 - 150, 1314, 92, 9);
    auto(x, 1300 + 2 * Math.sin(t * 22), .98, b.o.wagen, t * 9, true);
  };
  return (t) => {
    const nr = blaetter.findIndex((b, i) => t >= b.ab - .25 && t < (blaetter[i + 1]?.ab ?? 1e9) - .25);
    if (nr < 0) { // Stapel mit dem Haken
      blatt(blaetter[0], 3 + t);
      const zl = F.zeilen(cfg.hook, 190, 860, PL), px = F.passend(zl, 190, 860, PL); zl.forEach((s, i) => F.text(s, 56, 470 + i * px * 1.13, px, { ...PL, f: INK, sch: [7, 7, CREME] }));
    } else {
      const b = blaetter[nr], u = t - b.ab, rein = E.wucht(clamp((u + .25) / .4));
      if (rein < 1) { if (nr) blatt(blaetter[nr - 1], b.ab - blaetter[nr - 1].ab); else blatt(blaetter[0], 3 + t); }
      g.save(); g.translate(0, (1 - rein) * H); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = rein < 1 ? 50 : 0; g.fillStyle = '#F3E8CF'; g.fillRect(0, 0, W, H); g.shadowBlur = 0;
      blatt(b, u);
      // Ortsname gedruckt, Produkt als aufgeklebtes Foto
      const px = F.passend(b.name, 226, 860, PL), p = E.beide(seg(u, .5 * B, .5 * B + .3)); if (p > 0) { g.save(); g.beginPath(); g.rect(0, 262, W * p, 290); g.clip(); F.text(b.name, 56, 520, px, { ...PL, f: ['nacht', 'winter', 'schlafen'].includes(b.ort) ? CREME : INK, a: raus(t) }); g.restore(); }
      const S = Ps[nr], bb = S.passt(470, 430), k = E.feder(seg(u, 2 * B, 2 * B + .55)) * raus(t);
      if (k > .02) { const x = 610, y = 850, r0 = 292; g.save(); g.translate(x, y); g.rotate(.05 * Math.sin(u * 1.7) - .05); g.scale(k, k); g.fillStyle = INK; g.beginPath(); g.arc(9, 11, r0, 0, TAU); g.fill(); g.fillStyle = CREME; g.beginPath(); g.arc(0, 0, r0, 0, TAU); g.fill(); g.strokeStyle = b.o.wagen; g.lineWidth = 13; g.beginPath(); g.arc(0, 0, r0 - 20, 0, TAU); g.stroke(); S.zeig(0, 0, bb); g.restore(); }
      const w = E.wucht(seg(u, 2.5 * B, 2.5 * B + .4)); if (w > 0 && raus(t) > 0) { const zeile = b.wort, q = F.passend(zeile, 74, 560, TX), bw = F.breite(zeile, q, TX) + 56, bp = F.breite(b.preis, 74, PL) + 56; g.save(); g.globalAlpha = raus(t); g.translate((1 - w) * -900, 0); g.fillStyle = INK; g.fillRect(56, 1404, bw, 104); g.fillStyle = b.o.wagen; g.fillRect(56 + bw, 1404, bp, 104); F.text(zeile, 84, 1456 + q * .36, q, { ...TX, f: CREME }); F.text(b.preis, 84 + bw, 1484, 74, { ...PL, f: b.o.dunkel ? INK : '#FFFDF4' }); g.restore(); }
      g.restore();
    }
    const s = E.wucht(seg(t, z.ende - .15, z.ende + .4));
    if (s > 0) { // Letztes Blatt: alle vier
      g.save(); g.translate(0, (1 - s) * H); g.drawImage(bogen, 0, 0, W, H); g.fillStyle = '#D9412F'; g.fillRect(0, 0, W, 1040); g.fillStyle = '#F2B84B'; g.beginPath(); g.arc(491, 1040, 470, Math.PI, TAU); g.fill(); g.fillStyle = 'rgba(248,235,203,.5)'; for (let i = 0; i < 15; i++) { const w = Math.PI + (i + .5) / 15 * Math.PI; g.beginPath(); g.moveTo(491 + Math.cos(w - .03) * 490, 1040 + Math.sin(w - .03) * 490); g.lineTo(491 + Math.cos(w) * 1500, 1040 + Math.sin(w) * 1500); g.lineTo(491 + Math.cos(w + .03) * 490, 1040 + Math.sin(w + .03) * 490); g.fill(); } g.fillStyle = INK; g.fillRect(0, 1034, W, 12);
      Ps.forEach((S, i) => { const x = [270, 712, 270, 712][i], y = [476, 476, 826, 826][i], q = E.feder(seg(t, z.ende + .1 + i * .1, z.ende + .6 + i * .1)); if (q <= 0) return; g.save(); g.translate(x, y); g.scale(q, q); g.fillStyle = CREME; g.beginPath(); g.arc(0, 0, 164, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); S.zeig(0, 0, S.passt(250, 236)); g.restore(); });
      g.restore(); F.tafel(t, { ab: z.ende + .3, x: 56, y: 1170, b: 850, name: { ...PL, px: 118, f: INK, zeile: 1.12 }, knopf: { ...PL, px: 60, bg: '#D9412F', f: CREME, r: 0, h: 112 }, knopfAb: 36, versand: { ...TX, px: 42, f: INK } });
    }
    F.kennung({ ...TX, px: 30, r: 0, voll: [INK, CREME], leer: [CREME, INK, INK] });
  };
  function raus(t) { return 1 - seg(t, z.ende - .1, z.ende); }
}
