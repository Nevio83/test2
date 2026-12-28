// Zerlegt: Das Produkt steht im dunklen Studio, geht an seinen echten Fugen auseinander, die Kamera sieht sich zwei Stellen an, dann rastet alles wieder ein.

import { W, H, E, seg, clamp, lerp, MITTE, gemalt } from '../film.js';
import { kornfolge } from '../bild.js';
import { zerteile } from '../stuecke.js';
import { schilder } from '../schilder.js';

const HELL = '#F5F0E6', GOLD = '#D8B56C', GRAU = '#B9AFA2';
const FELD = { l: 60, r: 918, o: 520, u: 1500 };

export async function baue(F) {
  await F.schriften({ Inter: ['/schriften/inter-latin.woff2', '400 800'], Marcellus: ['/schriften/marcellus-latin.woff2', '400'] });
  const { cfg, g, z } = F, foto = await F.bild(cfg.foto), P = zerteile(foto, cfg.stuecke), R = Math.max(P.b, P.h), n = P.stuecke.length;
  const TX = { s: 'Inter', g: 800, lauf: -.02 }, titel = F.satz(cfg.hook, 72, 850, 170, TX), hoehe = titel.zl.length * titel.px * 1.1;
  const halb = Math.min(P.b, P.h) / R;                                   // lange, schmale Produkte dürfen weiter auseinander
  const ab = P.stuecke.map((s) => [s.weg[0] * R * lerp(.15, .2, halb), s.weg[1] * R * lerp(.13, .2, halb)]);

  // Auseinandergenommen: so groß wie möglich, ohne dass ein Schild auf dem Produkt liegt
  const x0 = Math.min(0, ...P.stuecke.map((s, i) => s.x + ab[i][0])), x1 = Math.max(P.b, ...P.stuecke.map((s, i) => s.x + s.b + ab[i][0])), y0 = Math.min(0, ...P.stuecke.map((s, i) => s.y + ab[i][1])), y1 = Math.max(P.h, ...P.stuecke.map((s, i) => s.y + s.h + ab[i][1]));
  const feld = { ...FELD, o: 316 + hoehe + 40 }, fb = feld.r - feld.l, fh = feld.u - feld.o, mass = (name) => { const s = schrift(name); return [s.b + 58, s.h]; };
  function schrift(name) {
    const [, kopf, sub = ''] = /^([^,]+), (.*\d.*)$/.exec(name) || [0, name], zl = F.zeilen(kopf, 40, 330, TX), b = Math.max(...zl.map((s) => F.breite(s, 40, TX)), sub ? F.breite(sub, 33, { s: 'Inter', g: 600 }) : 0);
    return { zl, sub, b, h: zl.length * 46 + (sub ? 42 : 0) };
  }
  const lage = (m, mx, my) => {
    const cx = mx - (x0 + x1) / 2 * m, cy = my - (y0 + y1) / 2 * m, dicht = gemalt(W / 6, H / 6, (q) => { q.scale(1 / 6, 1 / 6); q.translate(cx, cy); q.scale(m, m); q.drawImage(P.rest, 0, 0); P.stuecke.forEach((s, i) => q.drawImage(s.bild, s.x + ab[i][0], s.y + ab[i][1])); }).getContext('2d').getImageData(0, 0, W / 6, H / 6).data;
    const an = (x, y) => { const a = Math.round(x / 6), c = Math.round(y / 6); return a >= 0 && c >= 0 && a < W / 6 && c < H / 6 && dicht[(c * (W / 6) + a) * 4 + 3] > 60; };
    const s = schilder(P.stuecke.map((q, i) => ({ q, i, name: q.name, x: cx + (q.anker[0] + ab[i][0]) * m, y: cy + (q.anker[1] + ab[i][1]) * m })).filter((q) => q.name), an, feld, mass);
    return { m, cx, cy, s, eng: s.reduce((n, q) => n + (q.eng ? 9 : 0) + Math.max(0, q.lang - 300) / 100, 0) };
  };
  let L = null;
  for (let k = .98; k > .5 && (!L || L.eng); k *= .93) { const m = Math.min(fb / (x1 - x0), fh / (y1 - y0), 1.25) * k; for (const [dx, dy] of [[0, 0], [-.5, 0], [.5, 0], [0, .5], [0, -.5]]) { const q = lage(m, MITTE + dx * (fb - (x1 - x0) * m), (feld.o + feld.u) / 2 + dy * (fh - (y1 - y0) * m)); if (!L || q.eng < L.eng) L = q; if (!L.eng) break; } }

  // Ganz: steht auf dem Boden, am Ende kleiner über der Tafel
  const gross = Math.min(800 / P.b, 900 / P.h, 1.3), ruhe = { m: gross, cx: MITTE - P.b / 2 * gross, cy: 990 - P.h / 2 * gross }, klein = Math.min(720 / P.b, 640 / P.h, 1.1), zuletzt = { m: klein, cx: MITTE - P.b / 2 * klein, cy: 640 - P.h / 2 * klein };
  const spiegel = gemalt(P.b / 2, P.h / 2, (q, b, h) => { q.translate(0, h); q.scale(1, -1); q.drawImage(P.ganz, 0, 0, b, h); q.setTransform(1, 0, 0, 1, 0, 0); const v = q.createLinearGradient(0, 0, 0, Math.min(h, b * .55)); v.addColorStop(0, 'rgba(0,0,0,.34)'); v.addColorStop(1, 'rgba(0,0,0,0)'); q.globalCompositeOperation = 'destination-in'; q.fillStyle = v; q.fillRect(0, 0, b, h); });
  const dunkel = (bild) => gemalt(bild.width / 6 + 40, bild.height / 6 + 40, (q, b, h) => { q.filter = 'blur(6px)'; q.drawImage(bild, 20, 20, b - 40, h - 40); q.filter = 'none'; q.globalCompositeOperation = 'source-in'; q.fillStyle = '#000'; q.fillRect(0, 0, b, h); });
  const schatten = P.stuecke.map((s) => dunkel(s.bild)), schattenRest = dunkel(P.rest), korn = kornfolge(6, .1);
  const glanz = gemalt(P.b / 2, P.h / 2, () => {}), glanzG = glanz.getContext('2d');

  const los = P.stuecke.map((_, i) => z.teile + .05 + i * Math.min(.24, .7 / n)), zurueck = P.stuecke.map((_, i) => z.zusammen + .1 + (n - 1 - i) * Math.min(.16, .5 / n)), fest = Math.max(...zurueck) + .42;
  const halt = cfg.halt.map((q, i) => ({ ...q, ab: z.nah + i * (z.zusammen - z.nah) / cfg.halt.length, bis: z.nah + (i + 1) * (z.zusammen - z.nah) / cfg.halt.length }));
  const tippe = (ab, s) => s.split(/[ |]/).forEach((_, i) => F.klang(ab + i * .09, 'tipp', .7));
  tippe(.05, cfg.hook); los.forEach((t) => { F.klang(t, 'whoosh', .35); F.klang(t + .02, 'klick', .8); }); L.s.forEach((q) => F.klang(los[q.i] + .4, 'tipp', .9));
  halt.forEach((q) => { F.klang(q.ab, 'wisch', .5); F.klang(q.ab + .35, 'pop', .6); }); F.klang(z.zusammen, 'whoosh', .4); zurueck.forEach((t) => F.klang(t + .4, 'klack', .8)); F.klang(fest, 'schimmer', .4); F.klang(z.ende + .35, 'ting', .8);

  const weich = (t, a, b) => E.beide(seg(t, a, b)), mitte = (l) => [l.cx, l.cy, l.m], zwischen = (a, b, p) => a.map((v, i) => lerp(v, b[i], p));
  const weit = (t, i) => E.wucht(seg(t, los[i], los[i] + .75)) * (1 - E.ein(seg(t, zurueck[i], zurueck[i] + .42)));
  /** Lage des Fotos im Bild: linke obere Ecke und Maßstab. */
  const stellung = (t) => {
    let p = mitte(ruhe);
    p = zwischen(p, mitte(L), weich(t, z.teile - .1, z.teile + .7));
    p = zwischen(p, mitte(ruhe), weich(t, z.zusammen, z.zusammen + .6));
    return zwischen(p, mitte(zuletzt), weich(t, z.ende - .1, z.ende + .5));
  };
  const ort = (t, q) => { const [cx, cy, m] = stellung(t), i = q.stueck; return [cx + (q.x / 100 * P.b + (i >= 0 ? ab[i][0] * weit(t, i) : 0)) * m, cy + (q.y / 100 * P.h + (i >= 0 ? ab[i][1] * weit(t, i) : 0)) * m]; };

  return (t) => {
    const [cx, cy, m] = stellung(t), offen = weich(t, z.teile, z.teile + .5) * (1 - weich(t, z.zusammen + .1, fest)), mx = cx + P.b / 2 * m, my = cy + P.h / 2 * m, boden = cy + P.h * m;
    // Kamera: fährt immer ein wenig, geht bei jedem Halt nah heran
    let kx = MITTE, ky = 960, ks = 1 + .045 * t / F.dauer, nah = 0;
    const zu = 1 - weich(t, z.zusammen - .1, z.zusammen + .4);
    halt.forEach((q) => { const an = weich(t, q.ab - .1, q.ab + .45) * zu; if (an <= 0) return; const [hx, hy] = ort(t, q), s = clamp(1.05 / m, 1.35, 2.5); kx = lerp(kx, hx, an); ky = lerp(ky, hy + 120 / s, an); ks = lerp(ks, s, an); nah = Math.max(nah, an); });
    const wx = MITTE + 7 * Math.sin(t * .98), wy = 960 + 6 * Math.sin(t * 1.28 + 1);

    g.fillStyle = '#0C0B0A'; g.fillRect(0, 0, W, H);
    const lx = (mx - kx) * ks + wx, ly = (my - 40 - ky) * ks + wy, v = g.createRadialGradient(lx, ly, 40, lx, ly, 1050 * lerp(1, 1.3, nah)); v.addColorStop(0, '#3E372F'); v.addColorStop(.35, '#28231F'); v.addColorStop(.75, '#141210'); v.addColorStop(1, '#0C0B0A'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    g.save(); g.translate(wx, wy); g.scale(ks, ks); g.translate(-kx, -ky);
    g.imageSmoothingQuality = 'high';
    const steht = 1 - Math.max(weich(t, z.teile, z.teile + .3) * (1 - weich(t, fest - .1, fest + .25)), 0);
    if (steht > .01) { const f = g.createLinearGradient(0, boden - 30, 0, boden + 260); f.addColorStop(0, 'rgba(255,236,210,0)'); f.addColorStop(.16, 'rgba(255,236,210,.05)'); f.addColorStop(1, 'rgba(255,236,210,0)'); g.globalAlpha = steht; g.fillStyle = f; g.fillRect(-300, boden - 30, 1700, 300); g.drawImage(spiegel, cx, boden - 4, P.b * m, P.h * m); g.globalAlpha = 1; }
    const kipp = (-1.4 + 2.6 * E.sanft(seg(t, 0, z.teile))) * (1 - weich(t, z.teile - .2, z.teile + .3)) * Math.PI / 180, wippe = 5 * Math.sin(t * 2) * (1 - nah);
    g.translate(mx, my + wippe); g.rotate(kipp); g.translate(-P.b / 2 * m, -P.h / 2 * m); g.scale(m, m);
    const wurf = (b, x, y, br, ho, a) => { g.globalAlpha = a; g.drawImage(b, x - 120 + 6, y - 120 + R * .03, br + 240, ho + 240); g.globalAlpha = 1; };
    if (offen <= 0) {
      wurf(schattenRest, 0, 0, P.b, P.h, .35); g.drawImage(P.ganz, 0, 0);
      const l = t < z.teile ? seg(t, .3, 1.5) : seg(t, fest, fest + .9);
      if (l > 0 && l < 1) { const q = lerp(-.35, 1.35, E.sanft(l)), b = glanz.width, h = glanz.height, s = glanzG.createLinearGradient(b * (q - .18), 0, b * (q + .18), h * .3); s.addColorStop(0, 'rgba(255,236,205,0)'); s.addColorStop(.5, 'rgba(255,240,215,.5)'); s.addColorStop(1, 'rgba(255,236,205,0)'); glanzG.globalCompositeOperation = 'copy'; glanzG.drawImage(P.ganz, 0, 0, b, h); glanzG.globalCompositeOperation = 'source-in'; glanzG.fillStyle = s; glanzG.fillRect(0, 0, b, h); g.globalCompositeOperation = 'screen'; g.drawImage(glanz, 0, 0, P.b, P.h); g.globalCompositeOperation = 'source-over'; }
    } else {
      wurf(schattenRest, 0, 0, P.b, P.h, .35); g.drawImage(P.rest, 0, 0);
      // Was vor dem Gehäuse liegt, fliegt auch vor ihm
      [...P.stuecke.keys()].sort((a, b) => !!P.stuecke[a].mulde - !!P.stuecke[b].mulde).forEach((i) => {
        const s = P.stuecke[i], w = weit(t, i), dreh = (s.weg[0] * .05 + (i % 2 ? .02 : -.02) * Math.sin(t * 1.7 + i)) * w * (cfg.drehen ? 1 : .35), hx = s.x + s.b / 2, hy = s.y + s.h / 2;
        g.save(); g.translate(hx + ab[i][0] * w, hy + ab[i][1] * w + 6 / m * Math.sin(t * 2.1 + i * 1.7) * w); g.rotate(dreh); if (s.mulde) g.scale(1 + .04 * w, 1 + .04 * w); g.translate(-s.b / 2, -s.h / 2);
        wurf(schatten[i], 0, 0, s.b, s.h, .45 * w); g.drawImage(s.bild, 0, 0); g.restore();
      });
    }
    g.restore();
    // Einrasten: ein kurzer Lichtring
    const ring = seg(t, fest - .02, fest + .5); if (ring > 0 && ring < 1) { g.save(); g.strokeStyle = GOLD; g.globalAlpha = (1 - ring) * .7; g.lineWidth = 7 * (1 - ring) + 1; g.beginPath(); g.ellipse(mx, my, P.b * m * lerp(.5, .72, E.aus(ring)), P.h * m * lerp(.5, .66, E.aus(ring)), 0, 0, Math.PI * 2); g.stroke(); g.restore(); }

    // Schilder an den Stücken
    const weg = 1 - seg(t, z.nah - .15, z.nah + .1);
    L.s.forEach((q, nr) => {
      const a = seg(t, los[q.i] + .4, los[q.i] + .6) * weg; if (a <= 0) return;
      const s = schrift(q.name), p = E.aus(seg(t, los[q.i] + .36, los[q.i] + .7)), [ax, ay] = [q.x, q.y + 5 * Math.sin(t * 2)], links = q.tx + q.w / 2 < q.x;
      g.save(); g.globalAlpha = a; g.strokeStyle = GOLD; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(ax, ay); g.lineTo(lerp(ax, q.ex + (q.ex === q.tx ? -10 : q.ex === q.tx + q.w ? 10 : 0), p), lerp(ay, q.ey, p)); g.stroke(); g.fillStyle = GOLD; g.strokeStyle = 'rgba(13,12,11,.85)'; g.lineWidth = 4; g.beginPath(); g.arc(ax, ay, 9 * p, 0, Math.PI * 2); g.fill(); g.stroke(); g.restore();
      const x = q.tx + (1 - p) * (links ? 14 : -14);
      F.text(`0${nr + 1}`, x, q.ty + 38, 32, { s: 'Inter', g: 700, f: GOLD, a });
      s.zl.forEach((k, i) => F.text(k, x + 56, q.ty + 38 + i * 46, 40, { ...TX, f: HELL, a }));
      if (s.sub) F.text(s.sub, x + 56, q.ty + 34 + s.zl.length * 46, 33, { s: 'Inter', g: 600, f: GRAU, a });
    });
    // Nahaufnahmen
    halt.forEach((q) => {
      const a = seg(t, q.ab + .28, q.ab + .48) * (1 - seg(t, q.bis - .12, q.bis + .06)); if (a <= 0) return;
      const s = F.satz(q.text, 66, 800, 150, TX), p = E.aus(seg(t, q.ab + .28, q.ab + .6)), y = 1392 - (s.zl.length - 1) * s.px * 1.08, u = q.sub ? F.passend(q.sub, 40, 800, { s: 'Inter', g: 600 }) : 0;
      g.save(); g.globalAlpha = a; const v = g.createLinearGradient(0, y - 220, 0, y + 60); v.addColorStop(0, 'rgba(12,11,10,0)'); v.addColorStop(1, 'rgba(12,11,10,.86)'); g.fillStyle = v; g.fillRect(0, y - 220, W, H); g.fillStyle = GOLD; g.fillRect(60, y - s.px - 24, 96 * p, 6); g.restore();
      s.zl.forEach((k, i) => F.text(k, 60, y + i * s.px * 1.08 + (1 - p) * 22, s.px, { ...TX, f: HELL, a }));
      if (q.sub) F.text(q.sub, 60, 1392 + 62 + (1 - p) * 22, u, { s: 'Inter', g: 600, f: GRAU, a });
    });
    korn.length && (g.save(), g.globalAlpha = .5, g.globalCompositeOperation = 'overlay', g.drawImage(korn[Math.floor(t * 15) % 6], 0, 0, W, H), g.restore());

    F.kennung({ s: 'Inter', g: 700, px: 30, h: 60, r: 30, luft: 24, linie: 2, voll: [HELL, '#151311'], leer: ['rgba(20,18,16,.55)', HELL, 'rgba(245,240,230,.75)'] });
    const tAus = 1 - seg(t, z.nah - .15, z.nah + .1);
    titel.zl.forEach((s, i) => F.text(s, 56, 316 + titel.px * .8 + i * titel.px * 1.1, titel.px, { ...TX, f: HELL, a: tAus }));
    const unter = [[cfg.frage, .5, z.teile], [cfg.schluss, fest + .05, z.ende - .1]], uy = 316 + hoehe + 34;
    unter.forEach(([s, von, bis], i) => { if (!s) return; const a = seg(t, von, von + .25) * (1 - seg(t, bis - .2, bis)), q = F.satz(s, i ? 64 : 42, 850, 160, i ? TX : { s: 'Inter', g: 600 }); if (a > 0) q.zl.forEach((k, m2) => F.text(k, 58, (i ? 372 : uy) + m2 * q.px * 1.1, q.px, { ...(i ? TX : { s: 'Inter', g: 600 }), f: i ? HELL : GRAU, a })); });
    if (t >= z.ende) F.tafel(t, { ab: z.ende + .2, an: 'm', y: 1080, b: 780, name: { s: 'Inter', g: 800, px: 52, f: HELL, lauf: -.02 }, preis: { s: 'Marcellus', g: 400, px: 156, f: '#E4C077' }, knopf: { s: 'Inter', g: 800, px: 40, bg: GOLD, f: '#13100B', r: 50, h: 88 }, versand: { s: 'Inter', g: 700, px: 34, f: '#CFC4B0' } });
  };
}
