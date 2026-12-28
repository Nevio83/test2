// Linienplan: Die Kamera fährt mit der Bahn über einen Netzplan. An vier Haltestellen landet je ein Produkt, am Ende steht die ganze Linie als Perlschnur.

import { W, H, E, seg, clamp, lerp, TAU, gemalt, wuerfel } from '../film.js';
import { papier } from '../bild.js';

const PAPIER = '#F7F5EF', TINTE = '#15171C', FLUSS = '#BBD8EE', PARK = '#D8E8C8';
const FARBEN = ['#1B75BB', '#2F9A50', '#F2B705', '#7A4FA3', '#EE7F1A', '#8A5A3B', '#E27BB0', '#49B6E5', '#9ABF3B', '#5C6670'];

/** Geknickte Linie mit runden Ecken, gleichmäßig abgetastet, mit Normalen und Länge. */
function strecke(ecken, r = 90, schritt = 26) {
  const roh = [];
  ecken.forEach((p, i) => {
    const a = ecken[i - 1], b = ecken[i + 1]; if (!a || !b) { roh.push(p); return; }
    const la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), q = Math.min(r, la / 2, lb / 2), s = [p[0] + (a[0] - p[0]) / la * q, p[1] + (a[1] - p[1]) / la * q], e = [p[0] + (b[0] - p[0]) / lb * q, p[1] + (b[1] - p[1]) / lb * q];
    for (let k = 0; k <= 7; k++) { const u = k / 7, v = 1 - u; roh.push([v * v * s[0] + 2 * u * v * p[0] + u * u * e[0], v * v * s[1] + 2 * u * v * p[1] + u * u * e[1]]); }
  });
  const p = []; let l = 0;
  for (let i = 1; i < roh.length; i++) { const [x0, y0] = roh[i - 1], [x1, y1] = roh[i], d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(d / schritt)); for (let k = i > 1 ? 1 : 0; k <= n; k++) p.push({ x: lerp(x0, x1, k / n), y: lerp(y0, y1, k / n), l: l + d * k / n, nx: -(y1 - y0) / (d || 1), ny: (x1 - x0) / (d || 1) }); l += d; }
  return Object.assign(p, { lang: l, bei: (s) => { let a = 0, b = p.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (p[m].l <= s) a = m; else b = m; } const u = clamp((s - p[a].l) / (p[b].l - p[a].l || 1)); return { x: lerp(p[a].x, p[b].x, u), y: lerp(p[a].y, p[b].y, u), nx: p[b].nx, ny: p[b].ny }; } });
}

export async function baue(F) {
  await F.schriften({ Text: ['/schriften/chivo-latin.woff2', '400 800'], Punkt: 'vt323-400' });
  const { cfg, g, z } = F, r = wuerfel(F.saat + 3), ROT = '#E0213A', T = { s: 'Text', g: 800 }, M = { s: 'Text', g: 600 };
  const bilder = await Promise.all(cfg.halte.map((h) => F.bild(h.foto))), blatt = papier(PAPIER, { saat: 5, staerke: .3, b: W, h: H, fasern: 400 });
  const heim = strecke([[0, -2400], [0, 760], [430, 1190], [430, 1960], [-90, 2480], [-90, 3230], [470, 3790], [470, 5200]], 150), halt = [420, 1560, 2830, 4260].map((y) => heim.find((p) => p.y >= y).l);
  // Das übrige Netz: waagerecht, senkrecht und schräg, immer in 45-Grad-Schritten
  const netz = [];
  for (let i = 0; i < 10; i++) { const e = [[-1900, -830 + i * 590 + r.von(-60, 60)]]; let [x, y] = e[0]; while (x < 1900) { const a = r.von(260, 620); x += a; e.push([x, y]); if (r() < .75) { const d = r.von(120, 330), s = r() < .5 ? -1 : 1; x += d; y += d * s; e.push([x, y]); } } netz.push({ p: strecke(e, 80), f: FARBEN[i % 10], b: r.von(20, 27) }); }
  for (const [i, x0] of [-820, 900, -1350, 1420].entries()) { const e = [[x0, -2400]]; let [x, y] = e[0]; while (y < 5300) { y += r.von(300, 760); e.push([x, y]); if (r() < .8) { const d = r.von(120, 260), s = x > x0 ? -1 : 1; x += d * s; y += d; e.push([x, y]); } } netz.push({ p: strecke(e, 80), f: FARBEN[(i * 3 + 7) % 10], b: 24 }); }
  const fluss = strecke([[1500, -900], [1500, 300], [760, 1040], [760, 1500], [-620, 2880], [-620, 3500], [-1500, 4380], [-1500, 5300]], 260, 60), parks = [[-700, -420, 420, 460], [480, -60, 340, 380], [-620, 900, 330, 420], [900, 2500, 420, 520], [-1100, 1900, 360, 300], [1000, 3900, 460, 380], [-700, 4500, 380, 440]];
  const frei = (x, y) => heim.every((p) => Math.abs(p.x - x) > 130 || Math.abs(p.y - y) > 90), marken = []; for (const l of netz) for (let s = 120 + r() * 160; s < l.p.lang; s += r.von(210, 380)) { const p = l.p.bei(s); if (frei(p.x, p.y)) marken.push({ ...p, f: l.f, gross: r() < .3 }); }
  const namen = cfg.netz.map((n, i) => { const b = F.breite(n, 40, M) + 70, k = marken.filter((m) => m.x > -640 && m.x < 520 && m.y > -200 && m.y < 4700 && heim.every((q) => Math.abs(q.y - m.y) > 130 || q.x < m.x - 40 || q.x > m.x + b + 40)); return { n, m: k[Math.floor((i + .5) / cfg.netz.length * k.length)] }; }).filter((q) => q.m);

  // Kamera: Ziel auf dem Plan liegt bei (sx, sy) im Bild
  const FOK = 1700; let C = {}; const stell = (x, y, gier, neig, weit, sx, sy) => { const c = Math.cos(gier), s = Math.sin(gier), k = Math.cos(neig), n = Math.sin(neig); C = { c, s, k, n, sx, sy, x: x + s * weit * k, y: y - c * weit * k, z: weit * n, tx: x, ty: y }; };
  const pr = (X, Y, Z = 0) => { const dx = X - C.x, dy = Y - C.y, u = dx * C.c + dy * C.s, v = -dx * C.s + dy * C.c, w = Z - C.z, d = v * C.k - w * C.n; return d < 120 ? null : [C.sx + FOK * u / d, C.sy - FOK * (v * C.n + w * C.k) / d, FOK / d]; };
  const band = (p, b, f, von = -1e9, bis = 1e9) => { let l = [], u = []; g.fillStyle = f; const male = () => { if (l.length > 1) { g.beginPath(); l.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); for (let i = u.length - 1; i >= 0; i--) g.lineTo(u[i][0], u[i][1]); g.fill(); } l = []; u = []; };
    for (const q of p) { if (q.l < von || q.l > bis || Math.abs(q.x - C.tx) + Math.abs(q.y - C.ty) > 4600) { male(); continue; } const a = pr(q.x + q.nx * b / 2, q.y + q.ny * b / 2), c = pr(q.x - q.nx * b / 2, q.y - q.ny * b / 2); if (!a || !c) { male(); continue; } l.push(a); u.push(c); } male(); };
  const scheibe = (x, y, rad, f, rand, rf) => { const m = pr(x, y); if (!m || m[1] < -60 || m[1] > H + 80 || m[0] < -80 || m[0] > W + 80) return; const a = pr(x + rad, y), b = pr(x, y + rad); if (!a || !b) return; g.save(); g.transform(a[0] - m[0], a[1] - m[1], b[0] - m[0], b[1] - m[1], m[0], m[1]); g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.restore(); g.fillStyle = f; g.fill(); if (rand) { g.strokeStyle = rf; g.lineWidth = rand * m[2]; g.stroke(); } };
  const flachtext = (s, x, y, px, f) => { const m = pr(x, y); if (!m || m[1] < 380 || m[1] > H + 60 || m[0] < -400 || m[0] > W + 40) return; const a = pr(x + 1, y), b = pr(x, y - 1); g.save(); g.transform(a[0] - m[0], a[1] - m[1], b[0] - m[0], b[1] - m[1], m[0], m[1]); F.stelle(g, px, M); g.fillStyle = PAPIER; const w = g.measureText(s).width; g.globalAlpha = .82; g.fillRect(-6, -px * .82, w + 12, px * 1.08); g.globalAlpha = 1; g.fillStyle = f; g.fillText(s, 0, 0); g.restore(); };

  // Anzeige aus Leuchtpunkten, wie über der Zugtür
  const gross = new Map(), punkte = (s) => { if (!gross.has(s)) { const c = gemalt(150, 16, (q) => { q.font = '16px Punkt'; q.textBaseline = 'alphabetic'; q.fillStyle = '#fff'; q.fillText(s, 1, 13); }), d = c.getContext('2d').getImageData(0, 0, 150, 16).data, l = []; let b = 0; for (let x = 0; x < 150; x++) for (let y = 0; y < 16; y++) if (d[(y * 150 + x) * 4 + 3] > 110) { l.push([x, y]); b = Math.max(b, x); } gross.set(s, { l, b: b + 2 }); } return gross.get(s); };
  const anzeige = (zl, t0, t, y = 282) => { const p = zl.map(punkte), m = Math.min(8.2, 812 / Math.max(...p.map((q) => q.b))), zh = 14.6 * m, h = zl.length * zh + 44; g.save(); g.shadowColor = 'rgba(10,14,22,.35)'; g.shadowBlur = 34; g.shadowOffsetY = 14; g.fillStyle = '#121418'; g.beginPath(); g.roundRect(50, y, 878, h, 16); g.fill(); g.restore(); g.strokeStyle = '#3A3F48'; g.lineWidth = 4; g.stroke(); g.fillStyle = 'rgba(255,176,0,.055)'; g.beginPath(); for (let i = 0; i < 812 / m; i++) for (let k = 0; k < (h - 40) / m; k++) { g.rect(82 + i * m, y + 22 + k * m, m * .5, m * .5); } g.fill();
    zl.forEach((s, i) => { const n = Math.ceil(p[i].b * clamp((t - t0) / .28 - i * .4)); g.fillStyle = i ? '#FFC22E' : '#FFE3A0'; g.beginPath(); for (const [x, yy] of p[i].l) if (x < n) { const X = 82 + x * m + m * .42, Y = y + 22 + i * zh + (yy - .6) * m; g.moveTo(X + m * .46, Y); g.arc(X, Y, m * .46, 0, TAU); } g.fill(); F.tx.push({ s, x: 82, y: y + 22 + i * zh, w: p[i].b * m, h: zh * .8, px: zh * .8, a: 1 }); }); return y + h; };
  const rand = bilder.map((b) => { const m = 700 / Math.max(b.width, b.height), w = b.width * m, h = b.height * m, form = gemalt(w + 40, h + 40, (q) => { q.drawImage(b, 20, 20, w, h); q.globalCompositeOperation = 'source-in'; q.fillStyle = PAPIER; q.fillRect(0, 0, w + 40, h + 40); }); return gemalt(w + 40, h + 40, (q) => { for (let i = 0; i < 20; i++) q.drawImage(form, 13 * Math.cos(i * TAU / 20), 13 * Math.sin(i * TAU / 20)); }); });
  const produktBei = (i, x, y, hoehe, a = 1) => { const b = bilder[i], h = Math.min(hoehe, hoehe * 1.25 * b.height / b.width), w = h * b.width / b.height, k = Math.max(w, h) / 700; g.save(); g.globalAlpha = a; g.drawImage(rand[i], x - w / 2 - 20 * k, y - h - 20 * k, w + 40 * k, h + 40 * k); g.drawImage(b, x - w / 2, y - h, w, h); g.restore(); };
  const karte = (i, t0, t, raus) => { const h = cfg.halte[i], p = E.rueck(seg(t, t0, t0 + .38)) * (1 - E.ein(raus)); if (p <= 0) return; const x = 50, y = 1216, b = 878, hh = 284; g.save(); g.translate(0, (1 - p) * 760); g.save(); g.shadowColor = 'rgba(10,14,22,.3)'; g.shadowBlur = 36; g.shadowOffsetY = 16; g.fillStyle = '#FFFFFF'; g.beginPath(); g.roundRect(x, y, b, hh, 14); g.fill(); g.restore(); g.fillStyle = ROT; g.beginPath(); g.roundRect(x, y, 62, hh, [14, 0, 0, 14]); g.fill(); g.save(); g.translate(x + 43, y + hh / 2); g.rotate(-Math.PI / 2); F.text(`HALT ${i + 1}`, 0, 0, 36, { ...T, f: '#fff', an: 'm', deko: true, lauf: .08 }); g.restore(); g.strokeStyle = '#C9CCD2'; g.lineWidth = 4; g.setLineDash([4, 14]); g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 598, y + 24); g.lineTo(x + 598, y + hh - 24); g.stroke(); g.setLineDash([]);
    const n = F.satz(h.name, 56, 484, 128, T), k = F.satz(h.kann, 44, 484, 100, M), hoch = n.zl.length * n.px * 1.06 + k.zl.length * k.px * 1.12 + 12; let yy = y + (hh - hoch) / 2 + n.px * .82; n.zl.forEach((s) => { F.text(s, x + 92, yy, n.px, { ...T, f: TINTE }); yy += n.px * 1.06; }); yy += 12 - n.px * .82 + k.px * .84 + n.px * .02; k.zl.forEach((s) => { F.text(s, x + 92, yy, k.px, { ...M, f: '#474B52' }); yy += k.px * 1.12; });
    const e = seg(t, t0 + .5, t0 + .62); if (e > 0) { const px = F.passend(h.preis, 74, 226, T), m = lerp(1.7, 1, E.ein(e)); g.save(); g.translate(x + 738, y + hh / 2); g.scale(m, m); g.globalAlpha = e; F.text(h.preis, 0, px * .35, px, { ...T, f: ROT, an: 'm' }); g.restore(); } g.restore(); };

  const ab = (i) => z[`halt${i}`], ORT = (t) => { let s = lerp(0, halt[0] - 640, E.aus(seg(t, -.6, ab(0)))); cfg.halte.forEach((_, i) => { if (t >= ab(i)) s = lerp(i ? halt[i - 1] : halt[0] - 640, halt[i], E.beide(seg(t, ab(i), ab(i) + 1))); }); return s; };
  F.klang(0, 'surren', .5); F.klang(.05, 'gloeckchen', .7); cfg.halte.forEach((_, i) => { F.klang(ab(i), 'zug', .55); F.klang(ab(i) + .95, 'gloeckchen', .6); F.klang(ab(i) + 1.05, 'stellen', .9); F.klang(ab(i) + 1.6, 'stempel', .7); }); F.klang(z.ende, 'wisch', .8); F.klang(z.ende + .1, 'gloeckchen', .8); cfg.halte.forEach((_, i) => F.klang(z.ende + .35 + i * .14, 'plopp', .6));

  return (t) => {
    const s = ORT(t), i0 = cfg.halte.findLastIndex((_, i) => t >= ab(i)), ort = heim.bei(s), vor = heim.bei(Math.min(heim.lang, s + 220)), gier = -Math.atan2(vor.x - ort.x, vor.y - ort.y) * .55 + .05 * Math.sin(t * .7), steht = i0 < 0 ? 0 : seg(t, ab(i0) + .7, ab(i0) + 1.5) * (i0 < 3 ? 1 - seg(t, ab(i0 + 1), ab(i0 + 1) + .3) : 1), schluss = E.beide(seg(t, z.ende - .1, z.ende + .5));
    stell(ort.x + 60 * steht, ort.y + 40, gier + steht * (i0 % 2 ? .12 : -.12) * Math.min(1, (t - ab(Math.max(0, i0))) * .3), lerp(.8, .78, steht), lerp(1800, 1560, E.beide(steht)), 491, 1052);
    g.drawImage(blatt, 0, 0);
    g.strokeStyle = 'rgba(120,140,150,.16)'; g.lineWidth = 2; g.beginPath(); for (let k = -6; k <= 6; k++) { for (const [a, b] of [[[k * 420, C.ty - 1300], [k * 420, C.ty + 4200]], [[-2600, Math.round(C.ty / 420) * 420 + k * 420 + 1260], [2600, Math.round(C.ty / 420) * 420 + k * 420 + 1260]]]) { const u = pr(...a), v = pr(...b); if (u && v) { g.moveTo(u[0], u[1]); g.lineTo(v[0], v[1]); } } } g.stroke();
    for (const [x, y, b, h] of parks) { const e = [[x, y + 90], [x + 90, y], [x + b, y], [x + b, y + h - 90], [x + b - 90, y + h], [x, y + h]].map((q) => pr(...q)); if (e.every(Boolean)) { g.fillStyle = PARK; g.beginPath(); e.forEach(([a, c], k) => (k ? g.lineTo(a, c) : g.moveTo(a, c))); g.fill(); } }
    band(fluss, 230, FLUSS); for (const l of netz) { band(l.p, l.b + 14, PAPIER); band(l.p, l.b, l.f); }
    for (const m of marken) scheibe(m.x, m.y, m.gross ? 22 : 13, '#fff', m.gross ? 8 : 5, m.gross ? TINTE : m.f);
    for (const { n, m } of namen) flachtext(n, m.x + 34, m.y - 34, 40, '#3A3F48');
    band(heim, 78, PAPIER); band(heim, 56, ROT); halt.forEach((l, i) => { const p = heim.bei(l), an = t >= ab(i) + .9; scheibe(p.x, p.y, an ? 50 : 40, '#fff', 14, TINTE); if (an) scheibe(p.x, p.y, 22, ROT); });
    // Bahn
    if (schluss < 1) for (let k = 0; k < 3; k++) { const a = s - 60 - k * 118; band(heim, 50, TINTE, a - 108, a); band(heim, 38, '#FFFFFF', a - 104, a - 4); for (const o of [22, 52, 82]) { const q = heim.bei(a - o), n = 11; const e = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, v]) => pr(q.x + q.nx * n * u + q.ny * n * v, q.y + q.ny * n * u - q.nx * n * v)); if (e.every(Boolean)) { g.fillStyle = '#2B4C7E'; g.beginPath(); e.forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); } } }
    const dunst = g.createLinearGradient(0, 120, 0, 760); dunst.addColorStop(0, 'rgba(247,245,239,1)'); dunst.addColorStop(1, 'rgba(247,245,239,0)'); g.fillStyle = dunst; g.fillRect(0, 0, W, 760);
    // Das Produkt landet auf der Haltestelle
    cfg.halte.forEach((h, i) => { const an = seg(t, ab(i) + .72, ab(i) + 1.25); if (an <= 0 || (i0 > i + 1)) return; const p = heim.bei(halt[i]), q = pr(p.x, p.y); if (!q || q[1] > H + 700) return; const hoch = (1 - E.aufprall(an)) * 900, gr = 432 * q[2]; g.save(); g.globalAlpha = clamp(an * 3) * .3; g.fillStyle = '#0A1020'; g.beginPath(); g.ellipse(q[0], q[1] + 4, gr * .42 * (1 - hoch / 1500), gr * .09, 0, 0, TAU); g.filter = 'blur(12px)'; g.fill(); g.restore(); produktBei(i, q[0], q[1] + gr * .05 - hoch, gr, clamp(an * 5)); });
    if (schluss < 1) { if (i0 < 0) anzeige(cfg.hook.split('|'), -1, t); else anzeige([`Halt ${i0 + 1}:`, cfg.halte[i0].ort], ab(i0), t); if (i0 >= 0) karte(i0, ab(i0) + 1.05, t, i0 < 3 ? seg(t, ab(i0 + 1) - .22, ab(i0 + 1)) : 0); }
    if (schluss > 0) {
      g.save(); g.translate(0, (1 - schluss) * H); g.fillStyle = 'rgba(255,255,255,.93)'; g.fillRect(0, 0, W, H + 40); g.fillStyle = ROT; g.fillRect(0, 0, W, 14); const u = anzeige(['Endstation:', 'dein Zuhause'], z.ende + .1, t), y = u + 372, dx = 236; g.fillStyle = ROT; g.fillRect(0, y - 14, lerp(0, W, E.aus(seg(t, z.ende + .1, z.ende + .7))), 28);
      cfg.halte.forEach((h, i) => { const x = 138 + i * dx, p = E.feder(seg(t, z.ende + .3 + i * .14, z.ende + .8 + i * .14)); if (p <= 0) return; g.save(); g.translate(x, y); g.fillStyle = '#fff'; g.strokeStyle = TINTE; g.lineWidth = 11; g.beginPath(); g.arc(0, 0, 27 * p, 0, TAU); g.fill(); g.stroke(); const b = bilder[i], m = Math.min(216 / b.width, 290 / b.height) * p; g.drawImage(b, -b.width * m / 2, -46 - b.height * m, b.width * m, b.height * m); F.text(h.ort, 0, 78, F.passend(h.ort, 36, 214, T), { ...T, f: TINTE, an: 'm' }); F.text(h.preis, 0, 122, 34, { ...M, f: '#474B52', an: 'm' }); g.restore(); });
      F.tafel(t, { ab: z.ende + .5, x: 58, y: 1250, u: 1506, b: 850, name: { ...T, px: 66, f: TINTE }, knopf: { ...T, px: 54, bg: ROT, f: '#fff', r: 10, h: 108 }, versand: { ...M, px: 40, f: '#474B52' } }); g.restore();
    }
    F.kennung({ ...T, g: 700, px: 28, r: 8, voll: [TINTE, '#fff'], leer: ['#fff', TINTE, TINTE], linie: 3 });
  };
}
