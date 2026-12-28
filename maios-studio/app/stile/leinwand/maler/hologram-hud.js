// Lichtscanner: Ein Ring fährt hoch und baut das Produkt als Drahtbild aus Licht auf (die Tiefe kommt aus der Tiefenkarte). Es dreht sich, daneben stehen die echten Werte, dann wird es fest.

import { W, H, E, seg, clamp, lerp, TAU, gemalt, wuerfel } from '../film.js';
import { glut } from '../bild.js';
import { produkt } from '../produkt.js';

const C = '110,232,255', HELL = '#D9FAFF';

export async function baue(F) {
  await F.schriften({ Tech: ['orbitron-800', '800'], Mono: ['/schriften/chivo-mono-latin.woff2', '400 700'] });
  const { cfg, g, z } = F, P = await produkt(F), leuchte = glut(F, { staerke: .6, teiler: 6, weich: 6 }), r = wuerfel(cfg.id);
  const TX = { s: 'Tech', g: 800 }, M = { s: 'Mono', g: 700 }, haken = F.zeilen(cfg.hook, 92, 860, TX), hp = F.passend(haken, 92, 860, TX), eng = Math.max(0, haken.length - 2) * 100;
  const b = P.passt(640, 690 - eng), h = b * P.v, cx = 491, cy = 985 + eng * .55, tief = Math.min(b, h) * .5, T = P.d || P.a;
  const zd = (u, v) => (P.wert(T, clamp(u, 0, .999), clamp(v, 0, .999)) - .5) * tief;
  // Querlinien und Kanten als Punkte im Raum
  const quer = [], R = Math.round(clamp(h / 11, 30, 84));
  for (let j = 0; j <= R; j++) { let zug = null; const v = j / R; for (let x = 0; x <= b; x += 7) { const u = x / b; if (P.wert(P.a, Math.min(.999, u), Math.min(.999, v)) > .5) { if (!zug) quer.push(zug = { p: [], y: (v - .5) * h }); zug.p.push([(u - .5) * b, (v - .5) * h, zd(u, v)]); } else zug = null; } }
  const raum = (zug) => zug.p.map(([x, y]) => [(x - .5) * b, y * b - h / 2, zd(x, y / P.v)]);
  const kanten = [...P.umriss().map((q) => ({ p: raum(q), dick: 3.4 })), ...P.zuege({ viel: .6, min: 20 }).slice(0, 90).map((q) => ({ p: raum(q), dick: 2 }))];
  const punkte = P.hinweise(cfg.teile.slice(0, 4).map(([x, y, name], i) => ({ x: cx + (x / 100 - .5) * b, y: cy + (y / 100 - .5) * h, p: [(x / 100 - .5) * b, (y / 100 - .5) * h, zd(x / 100, y / 100)], name, i })), { x0: cx - b / 2, y0: cy - h / 2, b }, { l: 62, r: 918, o: 330 + haken.length * hp * 1.16, u: 1500 }, (n) => [F.breite(n, 34, M) + 40, 44]);
  const grund = gemalt(W, H, (q) => { const v = q.createRadialGradient(491, 900, 60, 491, 960, 1250); v.addColorStop(0, '#0B3444'); v.addColorStop(.5, '#061A26'); v.addColorStop(1, '#02080E'); q.fillStyle = v; q.fillRect(0, 0, W, H); q.fillStyle = `rgba(${C},.13)`; for (let y = 30; y < H; y += 54) for (let x = 30; x < W; x += 54) q.fillRect(x - 1.5, y - 1.5, 3, 3); });
  const staub = Array.from({ length: 60 }, () => [r() * W, r() * H, r.von(.3, 1), r.von(8, 40)]), zahlen = cfg.zahlen.slice(0, 3), fest = z.ende - .8;
  F.klang(0, 'surren', .8); F.klang(.4, 'steigt', .5); F.klang(z.eins, 'pieps', .5); punkte.forEach((_, i) => F.klang(z.eins + .3 + i * .6, 'tick', .8)); zahlen.forEach((_, i) => { F.klang(z.zwei + .1 + i * .55, 'pieps', .35); }); F.klang(fest, 'schimmer', .8); F.klang(z.ende + .1, 'kling', .6);

  return (t) => {
    g.drawImage(grund, 0, 0);
    const bau = E.beide(seg(t, -.35, z.eins - .1)), wird = E.beide(seg(t, fest, fest + .8)), schluss = E.beide(seg(t, z.ende - .1, z.ende + .6));
    const w = (.62 * Math.sin(t * .9 + .4)) * (1 - wird), k = lerp(1, Math.min(1, 640 / h), schluss), my = lerp(cy, 660, schluss) + 8 * Math.sin(t * 1.6), co = Math.cos(w), si = Math.sin(w);
    const pro = ([x, y, d]) => { const X = x * co + d * si, Z = d * co - x * si, s = 1100 / (1100 - Z) * k; return [cx + X * s, my + y * s, Z]; };
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const [x, y, a, v] of staub) { g.fillStyle = `rgba(${C},${.4 * a})`; g.fillRect(x, (y - t * v + 4000) % H, 3, 3); }
    // Sockel mit Ringen und Lichtkegel
    const fy = my + h / 2 * k + 46;
    const kegel = g.createLinearGradient(0, fy, 0, fy - h * k - 80); kegel.addColorStop(0, `rgba(${C},.24)`); kegel.addColorStop(1, `rgba(${C},0)`); g.fillStyle = kegel; g.beginPath(); g.moveTo(cx - 150, fy); g.lineTo(cx + 150, fy); g.lineTo(cx + b * .62 * k + 70, fy - h * k - 80); g.lineTo(cx - b * .62 * k - 70, fy - h * k - 80); g.fill();
    for (const [q, dreh, strich] of [[1, 1.2, [60, 22]], [.78, -1.7, [8, 14]], [.5, .8, []]]) { g.strokeStyle = `rgba(${C},.75)`; g.lineWidth = 4; g.setLineDash(strich); g.lineDashOffset = -t * 60 * dreh; g.beginPath(); g.ellipse(cx, fy, 330 * q * lerp(1, .8, schluss), 62 * q, 0, 0, TAU); g.stroke(); } g.setLineDash([]);
    // Drahtbild, nur unterhalb des Scanrings
    const grenze = lerp(h / 2 + 10, -h / 2 - 20, bau), deck = 1 - wird * .92, flimmer = .86 + .14 * Math.sin(t * 37) * Math.sin(t * 13);
    for (const l of quer) { if (l.y < grenze) continue; const neu = clamp(1 - (l.y - grenze) / 90); g.strokeStyle = `rgba(${neu ? '220,252,255' : C},${(.2 + .7 * neu) * deck * flimmer})`; g.lineWidth = 1.7 + neu * 2; g.beginPath(); l.p.forEach((q, i) => { const [x, y] = pro(q); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); }
    for (const l of kanten) { g.strokeStyle = `rgba(${C},${.85 * deck * flimmer})`; g.lineWidth = l.dick; g.beginPath(); let an = false; for (const q of l.p) { if (q[1] < grenze) { an = false; continue; } const [x, y] = pro(q); if (an) g.lineTo(x, y); else g.moveTo(x, y); an = true; } g.stroke(); }
    if (bau < 1) { const y = my + grenze * k, p = g.createRadialGradient(cx, y, 0, cx, y, b * .7 + 60); p.addColorStop(0, 'rgba(220,252,255,.35)'); p.addColorStop(1, `rgba(${C},0)`); g.save(); g.translate(0, y); g.scale(1, .16); g.translate(0, -y); g.fillStyle = p; g.beginPath(); g.arc(cx, y, b * .7 + 60, 0, TAU); g.fill(); g.strokeStyle = HELL; g.lineWidth = 7; g.stroke(); g.restore(); }
    g.restore();
    const foto = (schein) => { if (wird <= 0) return; g.save(); g.globalAlpha = wird; g.shadowColor = `rgba(${C},.55)`; g.shadowBlur = schein; P.zeig(cx, my, b * k); g.restore(); };
    foto(46);

    // Zeiger auf die Teile folgen der Drehung
    const raus = 1 - seg(t, z.ende - .3, z.ende);
    punkte.forEach((q) => {
      const ab = z.eins + .3 + q.i * .6, p = E.aus(seg(t, ab, ab + .4)), a = Math.min(raus, 1 - seg(t, z.zwei - .3, z.zwei)); if (p <= 0 || a <= 0) return;
      const [x, y] = pro(q.p);
      g.save(); g.globalAlpha = a; g.strokeStyle = HELL; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 12 + 5 * Math.sin(t * 6), 0, TAU); g.moveTo(x, y); g.lineTo(lerp(x, q.ex, p), lerp(y, q.ey, p)); g.stroke(); g.fillStyle = `rgba(4,24,34,${.8 * p})`; g.fillRect(q.tx - 12, q.ty - 4, q.w - 16, q.h + 8); g.strokeRect(q.tx - 12, q.ty - 4, (q.w - 16) * p, q.h + 8); g.restore();
      F.text(q.name, q.tx, q.ty + 34, 34, { ...M, f: HELL, a: a * seg(p, .5, 1) });
    });
    leuchte(.55);
    foto(0);                                                       // noch einmal darüber, sonst überstrahlt die Glut die echte Farbe

    F.kennung({ s: 'Mono', g: 700, px: 28, r: 0, voll: [HELL, '#04202B'], leer: ['rgba(4,24,34,.7)', HELL, HELL], linie: 3 });
    haken.forEach((s, i) => F.text(s, 60, 376 + i * hp * 1.16, hp, { s: 'Tech', g: 800, f: '#fff', a: raus * (1 - seg(t, z.zwei - .3, z.zwei)) }));
    // Werte als Anzeigen mit Skalenring
    zahlen.forEach(([zahl, einheit, wozu], i) => {
      const ab = z.zwei + .1 + i * .55, p = E.aus(seg(t, ab, ab + .6)); if (p <= 0 || raus <= 0) return;
      const x = [190, 491, 792][i], y = 440, wert = Number(String(zahl).replace(/\./g, '').replace(',', '.')), satz = Number.isFinite(wert) && !/[.,]/.test(String(zahl)) ? String(Math.round(wert * p)) : zahl;
      g.save(); g.globalAlpha = raus; g.lineWidth = 9; g.strokeStyle = `rgba(${C},.22)`; g.beginPath(); g.arc(x, y, 122, Math.PI * .8, Math.PI * 2.2); g.stroke(); g.strokeStyle = HELL; g.beginPath(); g.arc(x, y, 122, Math.PI * .8, Math.PI * (.8 + 1.4 * p)); g.stroke(); g.restore();
      F.text(satz, x, y + 20, F.passend(zahl, 66, 190, { s: 'Tech', g: 800 }), { s: 'Tech', g: 800, an: 'm', f: '#fff', a: raus });
      F.text(einheit, x, y + 66, F.passend(einheit, 34, 190, M), { ...M, an: 'm', f: HELL, a: raus });
      F.zeilen(wozu, 28, 270, { s: 'Mono', g: 500 }).slice(0, 2).forEach((s, n) => F.text(s, x, y + 142 + n * 34, 28, { s: 'Mono', g: 500, an: 'm', f: HELL, a: raus * p }));
    });
    if (t >= z.ende) F.tafel(t, { ab: z.ende + .15, x: 60, y: 1136, b: 850, name: { s: 'Mono', g: 700, px: 48, f: '#fff' }, preis: { s: 'Tech', g: 800, px: 150, f: '#fff' }, knopf: { s: 'Tech', g: 800, px: 44, bg: '#8CF0FF', f: '#03202B', r: 0 }, versand: { s: 'Mono', g: 500, px: 36, f: HELL } });
  };
}
