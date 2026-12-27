// Bedienungsanleitung für jedes Produkt: ein gedrucktes Blatt in Tinte und Orange, die Kamera fährt von Feld zu Feld.
// Was im Schritt neu ist, ist orange. Am Ende wird die Zeichnung zum echten Foto.

import { clamp, lerp, seg, E, gemalt, flaeche as leer, wuerfel, TAU } from '../film.js';
import { zeichne } from '../form.js';
import { Stoff, koernung } from '../bild.js';
import { ding, zeichen } from '../dinge.js';
import { schilder } from '../schilder.js';
import { makeView, arrow2 } from '/Marketing/cgi/spot/lib/zeichnung/iso.js';
import { hand } from '/Marketing/cgi/spot/lib/zeichnung/hand.js';
import * as K from '/Marketing/cgi/spot/lib/zeichnung/koerper.js';

const { TINTE, PAPIER, TON, linie, flaeche } = K;
const ORANGE = '#B83A0B', TISCH = '#D3CEC0';
const BW = 2160, FW = 1080, FH = 1280, OBEN = 500, BH = OBEN + 3 * FH + 330;
const FELD = (i) => [(i % 2) * FW, OBEN + Math.floor(i / 2) * FH];
const TF = { x: 80, y: 262, w: 820, h: 800 }, SF = { x: 80, y: 262, w: 820, h: 930 };
const WEISS = [TON.weiss[2], TON.weiss[1], TON.weiss[0]], NEU = [TON.neu[2], TON.neu[1], TON.neu[0]];
const STIL = { a: '#fff', b: TON.weiss[2], h: '#fff', c: TINTE, l: TINTE, lw: 5.5 }, STILN = { a: TON.neu[1], b: TON.neu[2], h: TON.neu[0], c: TINTE, l: TINTE, lw: 5.5 };

/** Das Produkt als gedruckte Strichzeichnung. */
function druck(S, breite, toene, lw) {
  const m = Math.ceil(lw * 2), z = S.zeichnung(breite, { sigma: 1.9, viel: .5, min: 22 });
  const c = gemalt(breite + 2 * m, breite * S.h / S.b + 2 * m, (g) => {
    g.translate(m, m);
    g.drawImage(S.stufen(breite, toene, { weich: 2.4, grenzen: [.3, .52] }), 0, 0);
    g.strokeStyle = TINTE; g.lineCap = g.lineJoin = 'round';
    g.lineWidth = lw * .6; zeichne(g, z.innen);
    g.lineWidth = lw; zeichne(g, z.aussen);
  });
  return { c, m, b: breite, h: breite * S.h / S.b };
}
const lege = (g, d, x, y) => g.drawImage(d.c, x - d.m, y - d.m);

export async function baue(F) {
  const { cfg, z: Z } = F, nr = `Nr. ${String(cfg.produkt).padStart(3, '0')}`;
  await F.schriften({ Chivo: ['/schriften/chivo-latin.woff2', '400 800'] });
  const probe = await F.bild(cfg.foto), q = Math.max(probe.width / probe.height, probe.height / probe.width);
  const S = await Stoff.aus(F, cfg.foto, clamp(Math.sqrt(420000 * q), 640, 1900));

  // ---------- Titelfeld ----------
  const [tb, th] = S.einpassen(TF.w - 130, TF.h - 110), tx = TF.x + (TF.w - tb) / 2, ty = TF.y + (TF.h - th) / 2;
  const titelBild = druck(S, tb, WEISS, 6);
  const dicht = (x, y) => { const u = (x - tx) / tb, q = (y - ty) / th; return u > 0 && u < 1 && q > 0 && q < 1 && S.wert(S.a, u, q) > .2; };
  const NUMMERN = schilder(cfg.teile.map(([x, y, name]) => ({ x: tx + x / 100 * tb, y: ty + y / 100 * th, name })), dicht, { l: TF.x + 14, r: TF.x + TF.w - 14, o: TF.y + 14, u: TF.y + TF.h - 14 }, () => [92, 92]).map((q) => [q.tx + 46, q.ty + 46]);
  const klein = S.einpassen(250, 330), kleinW = druck(S, klein[0], WEISS, 4.5), kleinN = druck(S, klein[0], NEU, 4.5);

  // ---------- Schritte: Bildausschnitt, Produkt einmal weiß und einmal orange ----------
  const [fb, fh] = S.einpassen(SF.w - 130, SF.h - 130);
  const SCH = cfg.schritte.map((s) => {
    const [cx, cy, zoom] = s.blick, breite = fb * zoom, hoch = fh * zoom, x0 = SF.x + SF.w / 2 - cx / 100 * breite, y0 = SF.y + SF.h / 2 - cy / 100 * hoch;
    return { ...s, breite, hoch, x0, y0, P: (x, y) => [x0 + x / 100 * breite, y0 + y / 100 * hoch], weiss: druck(S, breite, WEISS, 6), neu: druck(S, breite, NEU, 6), form: S.umrissPfad(breite) };
  });

  const papier = gemalt(BW, BH, (g) => {
    const w = wuerfel(7); g.fillStyle = PAPIER; g.fillRect(0, 0, BW, BH);
    for (let i = 0; i < 9000; i++) { const x = w() * BW, y = w() * BH, a = w() * Math.PI, l = 5 + w() * 20; g.strokeStyle = w() < .5 ? 'rgba(110,98,74,.07)' : 'rgba(255,255,255,.34)'; g.lineWidth = .8 + w() * .8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * .4); g.stroke(); }
  });
  const korn = (() => { const w = wuerfel(11), k = gemalt(720, 720, (g) => { for (let i = 0; i < 9000; i++) { g.fillStyle = w() < .72 ? `rgba(255,252,244,${.10 + .26 * w()})` : `rgba(60,50,34,${.05 + .07 * w()})`; const b = 1 + w() * 1.7; g.fillRect(w() * 720, w() * 720, b, b); } }); return F.g.createPattern(k, 'repeat'); })();

  // ---------- Kleinteile ----------
  let nah = true;
  const T = (g, s, x, y, px, o = {}) => F.text(s, x, y, px, { g: 700, lauf: px > 60 ? -.02 : -.005, ...o, deko: o.deko || !nah, ziel: g === F.g ? undefined : g });
  /** Wort für Wort gestempelt. */
  const schreib = (g, s, x, y, px, p, o = {}) => { const w = s.split(' '), m = { g: 700, lauf: px > 60 ? -.02 : -.005, ...o }, luecke = F.breite('a a', px, m) - F.breite('aa', px, m); let xx = x; w.forEach((v, i) => { const a = clamp(p * w.length - i); if (a > 0) T(g, v, xx, y - 14 * (1 - E.aus(a)), px, { ...o, a: a * (o.a ?? 1) }); xx += F.breite(v, px, m) + luecke; }); };
  const kasten = (g, f, lw = 6) => linie(g, [[f.x, f.y], [f.x + f.w, f.y], [f.x + f.w, f.y + f.h], [f.x, f.y + f.h]], lw, TINTE, true);
  const haken = (g, x, y, r, p, lw = 22, farbe = TINTE) => { if (p <= 0) return; g.save(); g.lineCap = g.lineJoin = 'round'; g.setLineDash([r * 3.4 * p, 9999]); g.lineWidth = lw; g.strokeStyle = farbe; g.beginPath(); K.weg(g, [[-1, .05], [-.3, .75], [1.05, -.8]].map(([a, b]) => [x + a * r, y + b * r]), false); g.stroke(); g.restore(); };
  const pfeil = (g, pts, dick, p, farbe = TINTE) => { if (p <= 0) return; let l = 0; const s = pts.slice(1).map((e, i) => Math.hypot(e[0] - pts[i][0], e[1] - pts[i][1])), ziel = s.reduce((a, b) => a + b, 0) * p, w = [pts[0]]; for (let i = 0; i < s.length; i++) { if (l + s[i] >= ziel) { const k = (ziel - l) / s[i]; w.push([lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)]); break; } l += s[i]; w.push(pts[i + 1]); } if (ziel < 8) return; arrow2(g, w, dick, { fill: farbe, haloColor: '#fff', headL: Math.min(dick * 1.7, ziel * .9) }); };
  const klick = (g, x, y, p, r = 30) => { if (p <= 0 || p >= 1) return; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .39, r0 = r + 26 * p, r1 = r0 + 40 * (1 - p); linie(g, [[x + Math.cos(a) * r0, y + Math.sin(a) * r0], [x + Math.cos(a) * r1, y + Math.sin(a) * r1]], 7); } };
  /** Hand aus dem Baukasten; Spitze des Zeigefingers oder Handfläche auf einen Bildpunkt. */
  const finger = (g, x, y, s, von, o = {}) => { const v = makeView({ cx: 0, cy: 0, s, az: 0, el: 20 }), ce = Math.cos(20 * Math.PI / 180), an = [x / s, -y / (s * ce), 0]; hand(v, { lw: 5, skin: '#FFFFFF', sleeve: TON.neu[1], frame: { x: -200, y: -300, w: 1500, h: 2200 }, ...(o.flach ? { palmAt: an } : { tipAt: an }), dir: [-von, o.steil ?? -.42, .3], palm: [von * -.35, -1, .02], side: von > 0 ? 'r' : 'l', pose: o.flach ? 'flat' : 'point', cuff: 2.4, ...o.mehr }); v.flush(g); };
  /** Stelle auf dem Produkt oder, mit a.feld, im Bildfeld (beides in Prozent). */
  const ort = (a, c) => (a.feld ? [SF.x + a.feld[0] / 100 * SF.w, SF.y + a.feld[1] / 100 * SF.h] : c.P(...a.p));

  /** Ein Ding oder, mit a.zei, ein Zeichen aus dem Zeichensatz. */
  const sache = (g, a, x, y, gr, neu, o = {}) => { if (a.zei) { g.save(); g.translate(x, y); g.rotate(o.dreh || 0); g.scale(o.mass ?? 1, o.mass ?? 1); zeichen(F, a.zei, 0, 0, gr, neu ? ORANGE : TINTE, { ziel: g, lw: 13 }); g.restore(); } else ding(g, a.ding, x, y, gr, neu ? STILN : STIL, o); };

  // ---------- Handlungen in den Schritten; u = Sekunden seit Beginn des Felds ----------
  const TU = {
    druck(g, u, a, c) {
      const [x, y] = c.P(...a.p), von = a.von || 1, rein = E.aus(seg(u, .3, .8)), takt = a.takt || .75, erst = 1.05, n = Math.max(1, Math.floor((c.dauer - erst - .5) / takt) + 1);
      let tief = 0, ring = 0;
      for (let i = 0; i < Math.min(n, a.mal || 3); i++) { const s = erst + i * takt; tief = Math.max(tief, 1 - Math.abs(clamp((u - s) / .16, -1, 1))); if (u >= s) ring = seg(u, s, s + .4); }
      if (a.halten && u > erst) tief = 1;
      klick(g, x, y, ring, 22 + (a.r || 0));
      const ab = (1 - tief) * 34;
      finger(g, x + von * (ab + (1 - rein) * 760), y - ab * .55 + (1 - rein) * 60, a.s || 20, von, a);
    },
    flach(g, u, a, c) {
      const [x, y] = c.P(...a.p), rein = E.aus(seg(u, .3, .8)), weg = c.senken(u);
      finger(g, x + (1 - rein) * 760, y + weg * (a.hub || 0) - 8, a.s || 21, 1, { flach: true, steil: -.1, mehr: { fingers: [[8, 16, 10, 6], [8, 18, 12, 1], [9, 18, 12, -5], [10, 18, 12, -11]] } });
    },
    pfeil(g, u, a, c) { const [x, y] = c.P(...a.p), [dx, dy] = a.von, p = E.aus(seg(u, a.ab ?? .35, (a.ab ?? .35) + .4)), h = 10 * Math.sin(u * 5), l = Math.hypot(dx, dy); pfeil(g, [[x + dx + dx / l * h, y + dy + dy / l * h], [x + dx / l * (26 + h), y + dy / l * (26 + h)]], a.dick || 40, p, a.farbe); },
    dreh(g, u, a, c) { const [x, y] = c.P(...a.p), r = a.r || 130, w0 = (a.w ?? -200) * Math.PI / 180, w1 = w0 + (a.bogen ?? 250) * Math.PI / 180, p = E.beide(seg(u, .4, 1.1)), wieder = seg(u, 1.5, 2.1), q = wieder > 0 && wieder < 1 ? E.beide(wieder) : p; const pts = []; for (let i = 0; i <= 40; i++) { const w = lerp(w0, w1, i / 40); pts.push([x + Math.cos(w) * r, y + Math.sin(w) * r * (a.flach ?? 1)]); } pfeil(g, pts, a.dick || 32, q); },
    rein(g, u, a, c) {
      const [x, y] = ort(a, c), [dx, dy] = a.von || [0, -330], gr = a.g || 150, mal = a.mal || 1, an = E.feder(seg(u, .15, .55));
      for (let i = 0; i < mal; i++) {
        const s = .75 + i * .5, p = E.ein(seg(u, s, s + .55)), fort = a.bleibt ? 0 : seg(u, s + .5, s + .6), da = i ? seg(u, s - .3, s - .1) : an;
        if (da <= 0 || fort >= 1) continue;
        if (!i && p < 1 && !a.ohneLinie) K.punktlinie(g, [x + dx, y + dy + gr * .45], [x, y - 10], (1 - p) * seg(u, .3, .7), 6);
        sache(g, a, x + dx * (1 - p) + (a.streu ? (i % 2 ? 1 : -1) * a.streu * (1 - p) : 0), y + dy * (1 - p), gr * (1 - .5 * fort), !(a.weiss || (a.bleibt && u > s + 1)), { mass: da, dreh: (a.dreh || 0) + (1 - p) * .12 * Math.sin(u * 4) });
      }
    },
    bleibt(g, u, a, c) { const [x, y] = ort(a, c); sache(g, a, x, y, a.g || 150, a.neu, { mass: a.ab ? E.feder(seg(u, a.ab, a.ab + .4)) : 1, dreh: (a.dreh || 0) + (a.wackelt || 0) * Math.sin(u * 5) }); },
    /** Verlässt das Bild oder das Gerät in Richtung von. */
    raus(g, u, a, c) { const [x, y] = ort(a, c), ab = a.ab ?? 1.1, p = E.ein(seg(u, ab, ab + .6)); if (p >= 1) return; sache(g, a, x + a.von[0] * p, y + a.von[1] * p, a.g || 150, a.neu, { dreh: (a.dreh || 0) + (a.kreisel || 0) * p, mass: a.klein ? 1 - .5 * p : 1 }); },
    /** Luft: kurze Wellen, die in Richtung w davonziehen. */
    wind(g, u, a, c) {
      const [x, y] = c.P(...a.p), ab = a.ab ?? .4; if (u < ab) return;
      g.save(); g.translate(x, y); g.rotate(a.w * Math.PI / 180);
      for (let i = 0; i < 7; i++) { const k = ((u - ab) * 1.3 + i * .37) % 1, s = (i - 3) * (a.weite || 26), r = 24 + (a.lang || 260) * k, p = []; for (let j = 0; j <= 10; j++) p.push([r + j * 11, s + 9 * Math.sin(j * .75 + i)]); g.globalAlpha = Math.min(1, (u - ab) * 4) * Math.sin(Math.PI * clamp(k * 1.02)); linie(g, p, 9, i % 2 ? TINTE : ORANGE); }
      g.restore();
    },
    fuell(g, u, a, c) {
      const [x0, y0] = c.P(a.r[0], a.r[1]), [x1, y1] = c.P(a.r[2], a.r[3]), p = E.sanft(seg(u, a.ab ?? 1.2, (a.ab ?? 1.2) + 1.1)); if (p <= 0) return;
      const y = lerp(y1, y0, p); g.save(); g.beginPath(); g.moveTo(x0, y1); for (let i = 0; i <= 24; i++) g.lineTo(lerp(x0, x1, i / 24), y + 7 * Math.sin(i * .7 + u * 7) * (p < 1 ? 1 : .35)); g.lineTo(x1, y1); g.closePath(); g.clip(); lege(g, c.neu, c.x0, c.y0); g.restore();
      g.save(); g.translate(c.x0, c.y0); g.clip(c.form, 'evenodd'); g.translate(-c.x0, -c.y0); g.beginPath(); for (let i = 0; i <= 24; i++) g[i ? 'lineTo' : 'moveTo'](lerp(x0, x1, i / 24), y + 7 * Math.sin(i * .7 + u * 7) * (p < 1 ? 1 : .35)); g.lineWidth = 5; g.strokeStyle = TINTE; g.stroke(); g.restore();
    },
    uhr(g, u, a, c) {
      const [x, y] = ort(a, c), r = a.r || 118, m = E.feder(seg(u, .25, .7)); if (m <= 0) return;
      g.save(); g.translate(x, y); g.scale(m, m);
      flaeche(g, [[-16, -r - 40], [16, -r - 40], [16, -r + 4], [-16, -r + 4]], TINTE); flaeche(g, [[-34, -r - 52], [34, -r - 52], [34, -r - 34], [-34, -r - 34]], TINTE);
      g.save(); g.rotate(.7); flaeche(g, [[-11, -r - 30], [11, -r - 30], [11, -r], [-11, -r]], TINTE); g.restore();
      g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fillStyle = '#fff'; g.fill();
      const w = TAU * clamp((u - .7) / Math.max(1, c.dauer - 1.2)); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r - 16, -TAU / 4, -TAU / 4 + w); g.closePath(); g.fillStyle = TON.neu[1]; g.fill();
      g.beginPath(); g.arc(0, 0, r, 0, TAU); g.lineWidth = 12; g.strokeStyle = TINTE; g.stroke();
      for (let i = 0; i < 12; i++) { const k = i * TAU / 12; linie(g, [[Math.cos(k) * (r - 14), Math.sin(k) * (r - 14)], [Math.cos(k) * (r - (i % 3 ? 26 : 34)), Math.sin(k) * (r - (i % 3 ? 26 : 34))]], i % 3 ? 5 : 8); }
      linie(g, [[0, 0], [Math.sin(w) * (r - 42), -Math.cos(w) * (r - 42)]], 11); g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.fillStyle = TINTE; g.fill(); g.restore();
      if (a.text) T(g, a.text, x, y + r + 74, 62, { an: 'm', g: 800, a: seg(u, .6, .8) });
    },
    dampf(g, u, a, c) {
      const [x, y] = c.P(...a.p), w = a.w * Math.PI / 180, ab = a.ab ?? 1.1; if (u < ab) return;
      for (let i = 0; i < 9; i++) { const k = ((u - ab) * 1.15 + i / 9) % 1, gen = Math.floor((u - ab) * 1.15 + i / 9); if (!gen && k > (u - ab) * 1.15) continue; const l = (a.lang || 330) * k, s = ((i * 37) % 11 - 5) / 5 * 58 * k, r = 10 + 46 * k; const px = x + Math.cos(w) * l - Math.sin(w) * s, py = y + Math.sin(w) * l + Math.cos(w) * s - 70 * k * k; g.save(); g.globalAlpha = 1 - seg(k, .72, 1); g.beginPath(); for (let j = 0; j < 5; j++) { const q = j * TAU / 5 + i; g.moveTo(px + Math.cos(q) * r * .5 + r * .62, py + Math.sin(q) * r * .4); g.arc(px + Math.cos(q) * r * .5, py + Math.sin(q) * r * .4, r * .62, 0, TAU); } g.lineWidth = 9; g.strokeStyle = TINTE; g.stroke(); g.fillStyle = '#fff'; g.fill(); g.restore(); }
    },
    spray(g, u, a, c) {
      const [x, y] = c.P(...a.p), w = a.w * Math.PI / 180, ab = a.ab ?? 1.1, z = wuerfel(5); if (u < ab) return;
      g.fillStyle = TON.neu[1];
      for (let i = 0; i < 150; i++) { const k0 = z(), s = z.glocke(), v = z.von(.7, 1.2), k = ((u - ab) * 1.5 * v + k0) % 1; if ((u - ab) * 1.5 * v + k0 < 1 && k < k0) continue; if ((u - ab) * 1.5 * v < k - .001 && u - ab < .7) continue; const l = (a.lang || 330) * k, b = s * (a.weite || .3) * l; g.globalAlpha = 1 - seg(k, .75, 1); g.beginPath(); g.arc(x + Math.cos(w) * l - Math.sin(w) * b, y + Math.sin(w) * l + Math.cos(w) * b, 5.5 - 2.5 * k, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    },
    strahl(g, u, a, c) {
      const [x, y] = ort(a, c), ab = a.ab ?? .9, p = E.aus(seg(u, ab, ab + .3)); if (p <= 0) return;
      const pts = []; for (let i = 0; i <= 26; i++) { const k = i / 26 * p; pts.push([x + a.nach[0] * k, y + a.nach[1] * k + (a.fall || 0) * k * k]); }
      const farbe = a.farbe === 'neu' ? TON.neu[1] : a.farbe || TON.wasser[0];
      K.rohr(g, pts, a.dick || 16, farbe, 4);
      const [ex, ey] = pts.at(-1); if (p >= 1) for (let i = 0; i < 6; i++) { const k = (u * 2.4 + i / 6) % 1, w = -Math.PI * (.12 + .76 * i / 5), r = 20 + 74 * k; g.save(); g.globalAlpha = 1 - k; g.beginPath(); g.arc(ex + Math.cos(w) * r, ey + Math.sin(w) * r + 60 * k * k, 9 - 4 * k, 0, TAU); g.fillStyle = farbe || TON.wasser[0]; g.fill(); g.lineWidth = 4; g.strokeStyle = TINTE; g.stroke(); g.restore(); }
    },
    licht(g, u, a, c) {
      const [x, y] = c.P(...a.p), w = a.w * Math.PI / 180, p = E.aus(seg(u, .9, 1.2)), auf = lerp(a.eng || .16, a.weit || .5, E.sanft(seg(u, 1.4, 2.3))) , l = a.lang || 900; if (p <= 0) return;
      g.save(); g.globalAlpha = .9 * p; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(w - auf) * l, y + Math.sin(w - auf) * l); g.lineTo(x + Math.cos(w + auf) * l, y + Math.sin(w + auf) * l); g.closePath(); g.fillStyle = '#F6C9A9'; g.fill(); g.lineWidth = 6; g.strokeStyle = TINTE; g.setLineDash([26, 20]); g.beginPath(); for (const s of [-auf, auf]) { g.moveTo(x, y); g.lineTo(x + Math.cos(w + s) * l, y + Math.sin(w + s) * l); } g.stroke(); g.restore();
    },
    leuchte(g, u, a, c) { const [x, y] = ort(a, c), r = a.r || 46, an = seg(u, a.ab ?? .8, (a.ab ?? .8) + .15); if (an <= 0) return; const k = .5 + .5 * Math.sin(u * 7); g.save(); g.globalAlpha = an; for (let i = 0; i < 12; i++) { const w = i * TAU / 12; linie(g, [[x + Math.cos(w) * r, y + Math.sin(w) * r * (a.flach ?? 1)], [x + Math.cos(w) * (r + 22 + 14 * k), y + Math.sin(w) * (r + 22 + 14 * k) * (a.flach ?? 1)]], 8, TON.neu[1]); } g.restore(); },
    zitter(g, u, a, c) { const [x, y] = c.P(...a.p); if (u < .7) return; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const r = (a.r || 90) + i * 30 + 8 * Math.sin(u * 40 + i), p = []; for (let k = 0; k <= 10; k++) { const w = -.55 + 1.1 * k / 10; p.push([x + s * Math.cos(w) * r, y + Math.sin(w) * r]); } linie(g, p, 7, i === 1 ? TON.neu[1] : TINTE); } },
    lupe(g, u, a, c) { const [x, y] = c.P(...a.p), r = a.r || 150, p = E.feder(seg(u, .5, 1)); if (p <= 0) return; g.save(); g.beginPath(); g.arc(x, y, r * p, 0, TAU); g.lineWidth = 40; g.strokeStyle = '#fff'; g.stroke(); g.lineWidth = 22; g.strokeStyle = TON.neu[1]; g.stroke(); g.restore(); for (const [k, l] of [[r * p + 18, 5], [r * p - 18, 5]]) { g.beginPath(); g.arc(x, y, Math.max(1, k), 0, TAU); g.lineWidth = l; g.strokeStyle = TINTE; g.stroke(); } },
    text(g, u, a, c) { const p = E.feder(seg(u, a.ab ?? .8, (a.ab ?? .8) + .4)); if (p <= 0) return; const [x, y] = ort(a, c); T(g, a.s, x, y, a.px || 64, { an: 'm', g: 800, f: a.f || TINTE, mass: p, a: clamp(p * 3) }); },
    ok(g, u, a, c) { haken(g, SF.x + SF.w - 92, SF.y + 92, 46, E.aus(seg(u, c.dauer - (a.vor || 1), c.dauer - (a.vor || 1) + .25)), 24); },
    /** Rad von unten, das Ventil kommt an die Stelle p. */
    reifen(g, u, a, c) {
      const [vx, vy] = c.P(...a.p), r = 470, x = vx, y = vy + 74 + r - 4;
      g.save(); g.translate(0, 150 * (1 - E.beide(seg(u, .55, 1.15))));
      for (const [k, f, l] of [[r, '#fff', 6], [r - 86, TON.weiss[2], 6], [r - 118, '#fff', 5]]) { g.beginPath(); g.arc(x, y, k, 0, TAU); g.fillStyle = f; g.fill(); g.lineWidth = l; g.strokeStyle = TINTE; g.stroke(); }
      for (let i = 0; i < 40; i++) { const w = i * TAU / 40; linie(g, [[x + Math.cos(w) * (r - 4), y + Math.sin(w) * (r - 4)], [x + Math.cos(w + .04) * (r - 34), y + Math.sin(w + .04) * (r - 34)]], 6); }
      flaeche(g, [[vx - 15, vy], [vx + 15, vy], [vx + 15, vy + 74], [vx - 15, vy + 74]], TON.neu[1]); kasten(g, { x: vx - 15, y: vy, w: 30, h: 74 }, 5); g.restore();
    }
  };

  // ---------- Felder ----------
  function titelfeld(g, t) {
    const zurueck = t > Z.zurueck + .4, blass = 1 - seg(t, Z.zurueck + .1, Z.zurueck + .4), f = TF, foto = E.sanft(seg(t, Z.foto - .12, Z.foto + .25));
    if (!zurueck) cfg.hook.forEach((s, i) => T(g, s, 74, 116 + i * 96, cfg.hookPx, { f: i ? ORANGE : TINTE, a: blass }));
    else cfg.name.forEach((s, i) => T(g, s, 74, (cfg.name.length > 1 ? 116 : 190) + i * 96, cfg.namePx, { a: E.aus(seg(t, Z.foto - .5, Z.foto - .1)) }));
    g.save(); g.beginPath(); g.rect(f.x, f.y, f.w, f.h); g.fillStyle = '#fff'; g.fill(); g.clip();
    if (foto < 1) lege(g, titelBild, tx, ty);
    if (foto > 0) { g.globalAlpha = foto; g.fillStyle = '#fff'; g.fillRect(f.x, f.y, f.w, f.h); g.imageSmoothingQuality = 'high'; g.drawImage(S.img, tx, ty, tb, th); g.globalAlpha = 1; }
    const licht = seg(t, Z.foto, Z.foto + .7); if (licht > 0 && licht < 1) { g.globalCompositeOperation = 'source-atop'; const x = lerp(f.x - 300, f.x + f.w + 300, licht), v = g.createLinearGradient(x - 160, 0, x + 160, 90); v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(.5, 'rgba(255,255,255,.75)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(f.x, f.y, f.w, f.h); }
    g.restore();
    kasten(g, f);
    // Nummern mit Linie ans Teil, darunter die Legende
    if (blass > 0) {
      g.save(); g.globalAlpha = blass;
      cfg.teile.forEach(([x, y], i) => {
        const ab = Z.teile + i * .42, p = seg(t, ab, ab + .22), k = E.feder(seg(t, ab + .16, ab + .6)); if (p <= 0) return;
        const a = [tx + x / 100 * tb, ty + y / 100 * th], e = NUMMERN[i], b = [lerp(a[0], e[0], E.aus(p)), lerp(a[1], e[1], E.aus(p))];
        linie(g, [a, b], 14, '#fff'); linie(g, [a, b], 5); g.beginPath(); g.arc(a[0], a[1], 11, 0, TAU); g.fillStyle = TON.neu[1]; g.fill(); g.lineWidth = 5; g.strokeStyle = TINTE; g.stroke();
        if (k > 0) { g.save(); g.translate(...e); g.scale(k, k); g.beginPath(); g.arc(0, 0, 40, 0, TAU); g.fillStyle = TON.neu[1]; g.fill(); g.lineWidth = 6; g.strokeStyle = TINTE; g.stroke(); T(g, String(i + 1), 0, 20, 54, { an: 'm', g: 800, f: '#fff', deko: true }); g.restore(); }
      });
      g.restore();
      cfg.teile.forEach(([, , s], i) => { const ab = Z.teile + i * .42 + .25, x = 74, y = 1128 + i * 62, a = blass * E.aus(seg(t, ab, ab + .25)); T(g, `${i + 1}`, x, y, 46, { f: ORANGE, g: 800, a }); T(g, s, x + 44, y, 46, { g: 500, a }); });
    }
    if (zurueck) {
      const p = E.feder(seg(t, Z.preis, Z.preis + .5)), l = E.feder(seg(t, Z.link, Z.link + .5));
      if (p > 0) T(g, cfg.ende.preis, 74, 1186, 116, { a: clamp(p * 3), g: 800, mass: lerp(.8, 1, p) });
      T(g, cfg.ende.versand, 76, 1246, 40, { g: 500, a: E.aus(seg(t, Z.preis + .15, Z.preis + .5)) });
      if (l > 0) { const d = 7 * Math.sin(Math.PI * seg(t, Z.link + .75, Z.link + 1.05)), m = lerp(.7, 1, l) * (1 + .035 * Math.max(0, Math.sin((t - Z.link - 1.2) * TAU)) * (t > Z.link + 1.2 ? 1 : 0)); g.save(); g.translate(708, 1140 + d * .6); g.scale(m, m); g.globalAlpha = clamp(l * 3); g.fillStyle = TINTE; g.fillRect(-183 - d, -45 - d, 384, 108); g.fillStyle = ORANGE; g.fillRect(-192, -54, 384, 108); T(g, cfg.ende.cta, 0, 17, 50, { an: 'm', f: '#fff' }); g.restore(); }
    }
  }

  function karton(g, t) {
    const V = K.sicht(652, 792, 12.3, 30), b = [0, 0, 0], M = [20.5, 38], z = Z.karton, auf = E.beide(seg(t, z + .15, z + .55)), neu = 1 - seg(t, z + 2, z + 2.5);
    const hoch = E.aus(seg(t, z + .5, z + 1)), rueber = E.beide(seg(t, z + .9, z + 1.45)), ab = E.ein(seg(t, z + 1.2, z + 1.6)), raus = rueber > .5;
    const [kx, ky] = K.P(V, [0, 2, 0]), px = lerp(kx, 226, rueber), py = lerp(lerp(ky, ky - 480, hoch), 800, ab), hops = ab >= 1 ? 1 + .06 * Math.exp(-(t - z - 1.6) * 12) * Math.sin((t - z - 1.6) * 40) : 1;
    const bild = () => { if (auf <= .3) return; g.save(); g.translate(px, py); g.scale(2 - hops, hops); lege(g, kleinW, -klein[0] / 2, -klein[1]); if (neu > 0) { g.globalAlpha *= neu; lege(g, kleinN, -klein[0] / 2, -klein[1]); } g.restore(); };
    K.karton(g, V, b, M, auf, { teil: 'hinten' });
    if (!raus) bild();
    K.karton(g, V, b, M, auf, { teil: 'vorn', schein: (gg, q) => { const R = (a, e, y0, y1, f, l) => { const p = [q(a, y0), q(e, y0), q(e, y1), q(a, y1)]; if (f) flaeche(gg, p, f); if (l) linie(gg, p, l, TINTE, true); }; R(.2, .8, .3, .62, '#fff', 3.4); linie(gg, [q(.2, .52), q(.8, .52)], 2.6); for (const [i, w] of [[.26, 2], [.31, 5], [.38, 3], [.43, 6], [.5, 2], [.55, 5], [.62, 3], [.68, 5], [.74, 2]]) linie(gg, [q(i, .34), q(i, .48)], w); linie(gg, [q(.26, .57), q(.58, .57)], 5); } });
    if (raus) bild();
    schreib(g, 'Im Karton:', 74, 116, 81, seg(t, z, z + .25));
    T(g, '1×', 80, 872, 62, { a: seg(t, z + 1.6, z + 1.75) });
    const p = seg(t, Z.gut, Z.gut + .3); if (p <= 0) return;
    g.save(); g.setLineDash([16, 14]); g.lineWidth = 5; g.strokeStyle = TINTE; g.globalAlpha = E.aus(p); g.strokeRect(80, 934, 820, 290); g.restore();
    const bb = F.breite('Gut zu wissen:', 56, { g: 700 }) + 28; g.save(); g.globalAlpha = E.aus(p); g.fillStyle = PAPIER; g.fillRect(112, 904, bb, 60); g.restore(); T(g, 'Gut zu wissen:', 126, 952, 56, { a: E.aus(p) });
    cfg.fakten.forEach((s, i) => { const ab2 = Z.gut + .3 + i * .55; haken(g, 150, 1052 + i * 96, 26, E.aus(seg(t, ab2, ab2 + .2)), 15, ORANGE); T(g, s, 212, 1072 + i * 96, F.passend(s, 56, 660, { g: 500 }), { g: 500, a: E.aus(seg(t, ab2, ab2 + .2)) }); });
  }

  const schritt = (n) => (g, t) => {
    const c = SCH[n], z = Z.schritte[n], u = t - z, f = SF, naechster = HALTE.find((h) => h[0] > z)?.[0] ?? Z.uebersicht, neu = 1 - E.sanft(seg(u, 1.5, 2));
    c.dauer = naechster - z;
    c.senken = (v) => { const a = c.schieb; return a ? E.sanft(seg(v, a.ab ?? .8, (a.ab ?? .8) + (a.lang || .5))) : 0; };
    T(g, String(n + 1), 74, 196, 236, { g: 800, lauf: -.04, f: ORANGE, deko: true });
    const x = 74 + (n ? 162 : 146), zeilen = c.zeilen; zeilen.forEach((s, i) => schreib(g, s, x, (zeilen.length > 1 ? 96 : 150) + i * 80, c.px, seg(u, .1 + i * .2, .32 + i * .2)));
    g.save(); g.beginPath(); g.rect(f.x, f.y, f.w, f.h); g.fillStyle = '#fff'; g.fill(); g.clip();
    const tut = (ebene) => { for (const a of c.tut) if ((a.hinten ? 0 : 1) === ebene) TU[a.a](g, u, a, c); };
    g.save();
    if (c.kipp) { const [px, py] = c.P(...c.kipp.um), w = c.kipp.w * Math.PI / 180 * E.beide(seg(u, .4, .95)) + (c.kipp.zitter || 0) * Math.sin(u * 5); g.translate(px + (c.kipp.dx || 0) * E.beide(seg(u, .4, .95)), py + (c.kipp.dy || 0) * E.beide(seg(u, .4, .95))); g.rotate(w); g.translate(-px, -py); }
    tut(0);
    const produkt = (d) => {
      if (c.stuecke) { // Stücke aus schnitte.js kommen an ihren Platz, gehen weg oder klappen um einen Punkt
        const S2 = c.stuecke.map((s) => {
          const bahn = (f) => { const w = new Path2D(); f.forEach(([x, y], i) => w[i ? 'lineTo' : 'moveTo'](...c.P(x, y))); w.closePath(); return w; }, ab = s.ab ?? .7, lang = s.lang ?? .55, v = s.zurueck ? E.beide(seg(u, ab, ab + lang)) : 1 - E.rueck(seg(u, ab, ab + lang));
          return { ...s, p: s.weg ? 1 : v, bahn: bahn(s.form), loch: s.mulde && bahn(s.mulde) };
        });
        g.save(); for (const s of S2) if (s.p > .001 && !s.loch) { const alles = new Path2D(); alles.rect(-4000, -4000, 9000, 9000); alles.addPath(s.bahn); g.clip(alles, 'evenodd'); } lege(g, d, c.x0, c.y0); g.restore();
        const imProdukt = (tu) => { g.save(); g.translate(c.x0, c.y0); g.clip(c.form, 'evenodd'); g.translate(-c.x0, -c.y0); tu(); g.restore(); };
        for (const s of S2) if (s.p > .001) imProdukt(() => { if (s.loch) { g.fillStyle = TON.weiss[2]; g.fill(s.loch); } g.lineWidth = 7; g.strokeStyle = TINTE; g.stroke(s.loch || s.bahn); });
        for (const s of S2) if (!s.weg && s.p > .001) {
          const [ux, uy] = s.um ? c.P(...s.um) : [0, 0];
          g.save(); if (s.um) { g.translate(ux, uy); g.rotate((s.winkel || 0) * Math.PI / 180 * s.p); g.translate(-ux, -uy); } else g.translate(s.von[0] * s.p, s.von[1] * s.p);
          g.save(); g.clip(s.bahn); lege(g, d, c.x0, c.y0); if (neu > 0) { g.globalAlpha = neu; lege(g, c.neu, c.x0, c.y0); } g.restore();
          imProdukt(() => { g.lineWidth = 7; g.strokeStyle = TINTE; g.stroke(s.bahn); }); g.restore();
        } else if (!s.weg && neu > 0) { g.save(); g.clip(s.bahn); g.globalAlpha = neu; lege(g, c.neu, c.x0, c.y0); g.restore(); }
        return;
      }
      if (!c.teil) { lege(g, d, c.x0, c.y0); return; }
      // Ein Teil des Produkts bewegt sich für sich: Rechteck ausschneiden und versetzen
      const { r, von, ab = .7, lang = .55, zurueck } = c.teil, [x0, y0] = c.P(r[0], r[1]), [x1, y1] = c.P(r[2], r[3]), p = zurueck ? E.beide(seg(u, ab, ab + lang)) : 1 - E.rueck(seg(u, ab, ab + lang)), R = [x0 - 20, y0 - 20, x1 - x0 + 40, y1 - y0 + 40];
      // Schnittkanten im Inneren des Produkts bekommen auf beiden Seiten eine Linie
      const kante = () => { g.save(); g.translate(c.x0, c.y0); g.clip(c.form, 'evenodd'); g.translate(-c.x0, -c.y0); const l = []; if (r[1] > 0) l.push([[x0, y0], [x1, y0]]); if (r[3] < 100) l.push([[x0, y1], [x1, y1]]); for (const s of l) linie(g, s, 7); g.restore(); };
      R[1] = r[1] > 0 ? y0 : R[1]; R[3] = (r[3] < 100 ? y1 : y1 + 20) - R[1];
      g.save(); g.beginPath(); g.rect(f.x - 900, f.y - 900, 2800, 2800); g.rect(...R); g.clip('evenodd'); lege(g, d, c.x0, c.y0); g.restore(); if (p > .01) kante();
      g.save(); g.translate(von[0] * p, von[1] * p); g.save(); g.beginPath(); g.rect(...R); g.clip(); lege(g, d, c.x0, c.y0); if (neu > 0) { g.globalAlpha = neu; lege(g, c.neu, c.x0, c.y0); } g.restore(); if (p > .01) kante(); g.restore();
    };
    produkt(c.weiss);
    // Das betroffene Teil ist zuerst orange
    if (c.neuR && neu > 0) {
      const eckig = Array.isArray(c.neuR[0]), [x0, y0] = eckig ? [0, 0] : c.P(c.neuR[0], c.neuR[1]), [x1, y1] = eckig ? [0, 0] : c.P(c.neuR[2], c.neuR[3]);
      g.save(); g.globalAlpha = neu * E.aus(seg(u, .15, .35)); g.beginPath();
      if (eckig) { c.neuR.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...c.P(...q))); g.closePath(); } else if (c.neuR[4]) g.ellipse((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, 0, 0, TAU); else g.rect(x0, y0, x1 - x0, y1 - y0);
      g.clip(); lege(g, c.neu, c.x0, c.y0); g.restore();
    }
    g.restore();
    tut(1);
    for (const s of c.stuecke || []) if (s.von && !s.weg && s.pfeil !== false) {   // Pfeil neben dem Stück, in Richtung der Bewegung
      const p = s.form.map(([x, y]) => c.P(clamp(x, 0, 100), clamp(y, 0, 100))), x0 = Math.min(...p.map((v) => v[0])), x1 = Math.max(...p.map((v) => v[0])), y0 = Math.min(...p.map((v) => v[1])), y1 = Math.max(...p.map((v) => v[1])), hoch = Math.abs(s.von[1]) > Math.abs(s.von[0]);
      const mx = hoch ? (x1 + 170 < f.x + f.w ? Math.min(x1 + 85, f.x + f.w - 70) : Math.max(x0 - 85, f.x + 70)) : (x0 + x1) / 2, my = hoch ? (y0 + y1) / 2 : (y0 - 170 > f.y ? y0 - 80 : Math.min(y1 + 85, f.y + f.h - 70)), l = Math.hypot(...s.von), [ex, ey] = s.von.map((v) => v / l), an = E.aus(seg(u, .3, .7)), h = 10 * Math.sin(u * 5), weit = Math.max(150, l * .85);
      const aussen = [mx + ex * (weit + h), my + ey * (weit + h)], innen = [mx + ex * h, my + ey * h];
      pfeil(g, s.zurueck ? [innen, aussen] : [aussen, innen], 40, an);
    }
    g.restore();
    kasten(g, f);
  };

  function vier(g, t) {
    const [kopf, ...dinge] = cfg.vier, z = Z.vier, zeilen = F.zeilen(kopf, cfg.vierPx, 830, { g: 700, lauf: -.02 });
    zeilen.forEach((s, i) => schreib(g, s, 74, (zeilen.length > 1 ? 104 : 150) + i * 92, cfg.vierPx, seg(t, z + .1 + i * .2, z + .35 + i * .2)));
    dinge.forEach(([name, zei], i) => {
      const x = 80 + (i % 2) * 420, y = 262 + Math.floor(i / 2) * 482, ab = z + .5 + i * Z.takt, p = E.feder(seg(t, ab, ab + .45)), an = 1 - E.sanft(seg(t, ab + Z.takt * .9, ab + Z.takt * .9 + .3));
      g.fillStyle = '#fff'; g.fillRect(x, y, 400, 448);
      if (p > 0) { const f = an > 0 ? K.misch(TINTE, ORANGE, an) : TINTE; g.save(); g.translate(x + 200, y + 178); g.scale(p, p); g.translate(-x - 200, -y - 178); zeichen(F, zei, x + 200, y + 178, 190, f, { ziel: g, lw: 13 }); g.restore(); T(g, name, x + 200, y + 384, F.passend(name, 54, 350, { g: 700 }), { an: 'm', a: clamp(p * 2) }); }
      kasten(g, { x, y, w: 400, h: 448 }, 6);
    });
  }

  const FELDER = [titelfeld, karton, schritt(0), schritt(1), schritt(2), vier];

  // ---------- Kamera ----------
  const steht = (i) => { const [x, y] = FELD(i); return [x + 540, y - 270 + 960, 1, 0]; }, f0 = steht(0), ganz = [BW / 2 + 6, BH / 2 - 56, .386, .026], KAM = [{ a: -1, b: 0, von: f0, nach: f0 }];
  let l = f0;
  const fahr = (a, d, nach, o = {}) => { KAM.push({ a, b: a + d, von: l, nach, ...o }); l = nach; F.klang(a - .02, 'wisch', o.st ?? .6); };
  const HALTE = [[Z.karton, 1], ...Z.schritte.map((z, i) => [z, 2 + i]), [Z.vier, 5]].sort((a, b) => a[0] - b[0]);
  HALTE.forEach(([z, i], n) => fahr(z - .5, .55, steht(i), { dip: n % 2 ? .1 : .06 }));
  fahr(Z.uebersicht, .8, ganz, { st: .8 }); fahr(Z.zurueck, .75, f0, { st: .8 });
  function kamera(t) {
    let k = f0;
    for (const s of KAM) { if (t < s.a) break; const p = E.beide(seg(t, s.a, s.b)); k = [lerp(s.von[0], s.nach[0], p), lerp(s.von[1], s.nach[1], p), Math.exp(lerp(Math.log(s.von[2]), Math.log(s.nach[2]), p)) * (1 - (s.dip || 0) * Math.sin(Math.PI * p)), lerp(s.von[3], s.nach[3], p)]; }
    const q = t > Z.stempel ? 9 * Math.exp(-(t - Z.stempel) * 12) * Math.sin((t - Z.stempel) * 80) : 0;
    return [k[0], k[1] + 5 * Math.sin(t * .9) + q, k[2] * (1 + .006 * Math.sin(t * .8)), k[3]];
  }

  const RAND = 260, puffer = leer(1080 + 2 * RAND, 1920 + 2 * RAND), pg = puffer.getContext('2d');
  function welt(g, t, [x, y, z, r], rand) {
    const B = 1080 + 2 * rand, H = 1920 + 2 * rand, x0 = x - B / 2 / z - 60, x1 = x + B / 2 / z + 60, y0 = y - H / 2 / z - 60, y1 = y + H / 2 / z + 60;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = TISCH; g.fillRect(0, 0, B, H);
    g.setTransform(z, 0, 0, z, B / 2, H / 2); g.rotate(r); g.translate(-x, -y);
    nah = z > .9;
    if (z < .98) { g.fillStyle = TINTE; g.fillRect(26, 26, BW, BH); }
    g.drawImage(papier, 0, 0);
    T(g, 'Bedienungsanleitung', 74, 260, 150, { g: 800, deko: true }); T(g, `${cfg.wort}, ${nr}`, 80, 372, 62, { g: 500, deko: true });
    linie(g, [[60, 440], [BW - 60, 440]], 6);
    FELDER.forEach((f, i) => { const [fx, fy] = FELD(i), hoch = i > 1 ? 0 : 60; if (fx > x1 || fx + FW < x0 || fy > y1 || fy + FH < y0) return; g.save(); g.beginPath(); g.rect(fx, fy - hoch, FW, FH + hoch); g.clip(); g.translate(fx, fy); f(g, t); g.restore(); });
    for (const n of [1, 2, 3]) linie(g, [[60, OBEN + n * FH - 6], [BW - 60, OBEN + n * FH - 6]], n === 3 ? 6 : 4);
    linie(g, [[FW, 440], [FW, OBEN + 3 * FH - 6]], 4);
    const rest = seg(t, Z.zurueck + .35, Z.zurueck + .75); if (rest > 0) { g.save(); g.globalAlpha = rest; g.fillStyle = PAPIER; g.fillRect(6, OBEN + FH - 14, FW - 12, FH); g.fillRect(FW - 12, 446, FW, 2 * FH); g.restore(); }
    T(g, nr, BW - 80, OBEN + 3 * FH + 196, 110, { an: 'r', g: 800, deko: true }); T(g, 'maiosshop.com', 80, OBEN + 3 * FH + 190, 70, { g: 500, deko: true });
    const p = seg(t, Z.stempel - .1, Z.stempel); if (p > 0 && t < Z.zurueck + .8) { const k = lerp(1.7, 1, E.ein(p)) * (1 + .03 * Math.exp(-(t - Z.stempel) * 14) * Math.sin((t - Z.stempel) * 60) * (t > Z.stempel ? 1 : 0)); g.save(); g.translate(1100, 2760); g.rotate(-.14); g.scale(k, k); g.globalAlpha = clamp(p * 1.6) * .96; g.fillStyle = ORANGE; g.beginPath(); g.roundRect(-860, -330, 1720, 660, 34); g.fill(); g.strokeStyle = PAPIER; g.lineWidth = 16; g.beginPath(); g.roundRect(-818, -288, 1636, 576, 18); g.stroke(); T(g, cfg.stempel, 0, 150, F.passend(cfg.stempel, 440, 1500, { g: 800, lauf: -.02 }), { an: 'm', g: 800, f: PAPIER }); g.restore(); }
    linie(g, [[0, 0], [BW, 0], [BW, BH], [0, BH]], 6, TINTE, true);
    g.save(); g.beginPath(); g.rect(0, 0, BW, BH); g.rect(TF.x, OBEN + TF.y, TF.w, TF.h); g.clip('evenodd'); g.fillStyle = korn; g.fillRect(Math.max(0, x0), Math.max(0, y0), Math.min(BW, x1) - Math.max(0, x0), Math.min(BH, y1) - Math.max(0, y0)); g.restore();
  }

  // ---------- Klänge ----------
  cfg.teile.forEach((_, i) => F.klang(Z.teile + i * .42 + .18, 'plopp', .8));
  F.klang(Z.karton + .2, 'karton', .8); F.klang(Z.karton + .6, 'hoch', .6); F.klang(Z.karton + 1.6, 'stellen', .9);
  cfg.fakten.forEach((_, i) => F.klang(Z.gut + .34 + i * .55, 'haken', .8));
  cfg.schritte.forEach((s, i) => s.klang.forEach(([ab, typ, st = 1]) => F.klang(Z.schritte[i] + ab, typ, st)));
  [0, 1, 2, 3].forEach((i) => F.klang(Z.vier + .54 + i * Z.takt, 'plopp', .8));
  F.klang(Z.stempel, 'stempel', 1.2); F.klang(Z.foto, 'glanz'); F.klang(Z.preis, 'plopp'); F.klang(Z.link + .78, 'klick');

  return (t) => {
    const g = F.g, blende = .5 / 30, k0 = kamera(t), k1 = kamera(t + blende), weg = Math.max(Math.hypot(k1[0] - k0[0], k1[1] - k0[1]) * k0[2], Math.abs(k1[2] / k0[2] - 1) * 960), n = Math.min(32, Math.ceil(weg / 5));
    if (n < 2) welt(g, t, k0, 0);
    else {
      // Schnelle Fahrt: ein Bild mit Rand, entlang der Bewegung gemittelt
      const m = kamera(t + blende / 2); welt(pg, t, m, RAND);
      for (let j = 0; j < n; j++) { const k = kamera(t + blende * j / (n - 1)), z = k[2] / m[2], c = Math.cos(m[3]), s = Math.sin(m[3]), dx = (m[0] - k[0]) * m[2], dy = (m[1] - k[1]) * m[2]; g.setTransform(1, 0, 0, 1, 540, 960); g.rotate(k[3] - m[3]); g.scale(z, z); g.translate(dx * c - dy * s, dx * s + dy * c); g.globalAlpha = 1 / (j + 1); g.drawImage(puffer, -540 - RAND, -960 - RAND); }
      g.globalAlpha = 1;
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    F.kennung({ r: 0, h: 60, px: 30, g: 500, voll: [TINTE, PAPIER], leer: ['#fff', TINTE, TINTE], linie: 3 });
  };
}
