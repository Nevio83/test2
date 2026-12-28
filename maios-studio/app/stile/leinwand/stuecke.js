// Ein Produktfoto entlang der Schnittlinien aus stile/schnitte.js in Stücke zerlegen.

import { gemalt } from './film.js';

const weg = (p, b, h) => { const w = new Path2D(); p.forEach(([x, y], i) => (i ? w.lineTo(x / 100 * b, y / 100 * h) : w.moveTo(x / 100 * b, y / 100 * h))); w.closePath(); return w; };

/** Sichtbare Fläche eines Bildes, grob gezählt: { x0, y0, x1, y1, x, y } mit der Mitte aller Bildpunkte. */
function flaeche(c) {
  const k = Math.max(1, Math.max(c.width, c.height) / 160), b = Math.ceil(c.width / k), h = Math.ceil(c.height / k), d = gemalt(b, h, (g) => g.drawImage(c, 0, 0, b, h)).getContext('2d').getImageData(0, 0, b, h).data;
  let x0 = b, y0 = h, x1 = 0, y1 = 0, sx = 0, sy = 0, n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) if (d[(y * b + x) * 4 + 3] > 100) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); sx += x + .5; sy += y + .5; n++; }
  return n ? { x0: x0 * k, y0: y0 * k, x1: x1 * k, y1: y1 * k, x: sx / n * k, y: sy / n * k } : null;
}

/** Entfernt lose Splitter, die eine Schnittlinie neben einem Stück stehen lässt: klein gegen das ganze Gerät und gegen das Stück selbst. */
function ohneSplitter(c, alles) {
  const k = Math.max(1, Math.max(c.width, c.height) / 220), b = Math.ceil(c.width / k), h = Math.ceil(c.height / k), d = gemalt(b, h, (g) => g.drawImage(c, 0, 0, b, h)).getContext('2d').getImageData(0, 0, b, h).data;
  const nr = new Int32Array(b * h), zahl = [0];
  for (let i = 0; i < b * h; i++) if (d[i * 4 + 3] > 100 && !nr[i]) {
    const n = zahl.push(0) - 1, stapel = [i]; nr[i] = n;
    while (stapel.length) { const j = stapel.pop(), x = j % b, y = (j / b) | 0; zahl[n]++;
      for (let yy = Math.max(0, y - 1); yy <= Math.min(h - 1, y + 1); yy++) for (let xx = Math.max(0, x - 1); xx <= Math.min(b - 1, x + 1); xx++) { const q = yy * b + xx; if (d[q * 4 + 3] > 100 && !nr[q]) { nr[q] = n; stapel.push(q); } } }
  }
  const summe = zahl.reduce((a, v) => a + v, 0), lose = new Set(zahl.keys().filter((n) => n && zahl[n] < .0045 * (alles || summe) && zahl[n] < .08 * summe));
  if (lose.size) {
    const loch = gemalt(b, h, (g) => { const im = g.createImageData(b, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) { const i = y * b + x; if (nr[i] && !lose.has(nr[i])) continue;
        for (let yy = Math.max(0, y - 1); yy <= Math.min(h - 1, y + 1); yy++) for (let xx = Math.max(0, x - 1); xx <= Math.min(b - 1, x + 1); xx++) if (lose.has(nr[yy * b + xx])) im.data[i * 4 + 3] = 255; }
      g.putImageData(im, 0, 0); });
    const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; g.imageSmoothingEnabled = false; g.drawImage(loch, 0, 0, b * k, h * k); g.restore();
  }
  return summe;
}

/**
 * foto → { b, h, ganz, rest, restMitte, stuecke }: ganz und rest (was am Platz bleibt) sind Bilder in voller Größe b × h, längste Seite höchstens gross.
 * Jedes Stück hat { bild, x, y, b, h } (sein Platz im Foto), anker und mitte in Bildpunkten des Fotos und name, weg wie in der Vorgabe.
 */
export function zerteile(foto, stuecke, { gross = 1400, mulde = ['#2A2622', '#0D0B0A'], kante = 'rgba(0,0,0,.4)' } = {}) {
  const fb = foto.naturalWidth || foto.width, fh = foto.naturalHeight || foto.height, k = Math.min(1, gross / Math.max(fb, fh)), b = Math.round(fb * k), h = Math.round(fh * k), dick = Math.max(b, h) * .005;
  const ganz = gemalt(b, h, (g) => { g.imageSmoothingQuality = 'high'; g.drawImage(foto, 0, 0, b, h); });
  const alles = ohneSplitter(ganz);
  const teile = stuecke.map((s) => {
    const p = weg(s.form, b, h), voll = gemalt(b, h, (g) => { g.save(); g.clip(p); g.drawImage(ganz, 0, 0); g.restore(); g.globalCompositeOperation = 'source-atop'; g.strokeStyle = kante; g.lineWidth = dick; g.stroke(p); });
    ohneSplitter(voll, alles);
    const f = flaeche(voll);
    if (!f) throw new Error(`Leeres Stück: ${s.name || 'ohne Namen'}`);
    const x = Math.max(0, Math.floor(f.x0 - 12)), y = Math.max(0, Math.floor(f.y0 - 12)), bb = Math.min(b, Math.ceil(f.x1 + 12)) - x, hh = Math.min(h, Math.ceil(f.y1 + 12)) - y;
    return { ...s, p, bild: gemalt(bb, hh, (g) => g.drawImage(voll, -x, -y)), x, y, b: bb, h: hh, mitte: [f.x, f.y], anker: s.anker ? [s.anker[0] / 100 * b, s.anker[1] / 100 * h] : [f.x, f.y] };
  });
  const rest = gemalt(b, h, (g) => {
    g.drawImage(ganz, 0, 0);
    for (const t of teile) if (!t.mulde) { g.globalCompositeOperation = 'destination-out'; g.fill(t.p); }
    g.globalCompositeOperation = 'source-atop';
    for (const t of teile) {
      if (t.mulde) { const v = g.createLinearGradient(0, t.y, 0, t.y + t.h); v.addColorStop(0, mulde[1]); v.addColorStop(1, mulde[0]); g.fillStyle = v; g.fill(weg(t.mulde, b, h)); }
      g.strokeStyle = kante; g.lineWidth = dick; g.stroke(t.mulde ? weg(t.mulde, b, h) : t.p);
    }
  });
  ohneSplitter(rest, alles);
  const m = flaeche(rest);
  return { b, h, ganz, rest, restMitte: m ? [m.x, m.y] : [b / 2, h / 2], stuecke: teile };
}
