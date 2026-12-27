// Gegenstände für alle Leinwand-Stile, einmal gezeichnet in einem Feld von 100 × 100. Jede Form trägt eine Rolle,
// der Stil sagt, wie eine Rolle aussieht: a Körper, b zweite Farbe, c dunkel, h hell, l nur Linie.

import { TAU } from './film.js';

const kreis = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

export const DINGE = {
  tropfen: [['a', 'M50 6C62 26 80 44 80 64A30 30 0 1 1 20 64C20 44 38 26 50 6Z'], ['l', 'M34 66A17 17 0 0 0 46 81']],
  kartoffel: [['a', 'M12 56C9 34 28 20 50 22C76 24 94 38 91 59C88 80 66 86 46 83C27 80 15 74 12 56Z'], ['l', 'M35 43l3 2M59 38l3 -1M71 57l2 3M44 67l4 0M26 58l2 2']],
  karotte: [['b', 'M66 26C62 12 68 5 77 2C79 8 78 13 76 17C83 9 92 8 98 13C95 22 87 26 78 28Z'], ['a', 'M70 21C81 25 84 38 75 47L25 88C16 95 7 92 12 81L49 28C55 20 63 18 70 21Z'], ['l', 'M46 34L57 43M34 51L46 61M25 66L33 73']],
  apfel: [['b', 'M54 19C62 8 74 7 82 11C75 22 63 25 54 19Z'], ['a', 'M50 31C40 20 16 22 14 48C12 72 29 95 42 93C47 92 47 90 50 90C53 90 53 92 58 93C71 95 88 72 86 48C84 22 60 20 50 31Z'], ['l', 'M50 31C50 22 52 15 57 9M26 46C27 38 31 34 37 32']],
  schale: [['a', 'M6 38H94C94 65 76 84 62 87V93H38V87C24 84 6 65 6 38Z'], ['h', 'M6 38A44 10 0 0 1 94 38A44 10 0 0 1 6 38Z']],
  zahn: [['a', 'M28 14Q50 24 72 14Q92 18 85 46Q78 62 74 83Q70 93 64 81Q60 61 50 61Q40 61 36 81Q30 93 26 83Q22 62 15 46Q8 18 28 14Z'], ['l', 'M27 27Q22 33 25 42']],
  sonne: [['a', kreis(50, 50, 21)], ['l', Array.from({ length: 8 }, (_, i) => { const w = i * TAU / 8, c = Math.cos(w), s = Math.sin(w); return `M${50 + 31 * c} ${50 + 31 * s}L${50 + 44 * c} ${50 + 44 * s}`; }).join('')]],
  stopp: [['a', 'M32 5H68L95 32V68L68 95H32L5 68V32Z'], ['l', 'M35 12H65L88 35V65L65 88H35L12 65V35Z']],
  bit: [['a', 'M0 43H28V35H58V43L97 46V54L58 57V65H28V57H0Z'], ['l', 'M28 43V57M58 43V57']],
  hahn: [['b', 'M30 22V12H20V4H58V12H48V22Z'], ['a', 'M2 22H58C79 22 92 34 92 54V64H70V54C70 47 66 44 58 44H2Z'], ['l', 'M70 57H92']],
  pommes: [['a', 'M30 2H44V96H30Z'], ['l', 'M44 2L56 8V100L44 96']]
};

const pfade = new Map();
const pfad = (d) => { if (!pfade.has(d)) pfade.set(d, new Path2D(d)); return pfade.get(d); };

/** Ding mittig auf (x, y). stil = { a, b, c, h (Füllfarben), l (Linienfarbe), lw (Strichstärke im Bild) } */
export function ding(g, name, x, y, groesse, stil, { dreh = 0, spiegel = false, mass = 1 } = {}) {
  const k = groesse / 100;
  g.save();
  g.translate(x, y); if (dreh) g.rotate(dreh); g.scale((spiegel ? -k : k) * mass, k * mass); g.translate(-50, -50);
  g.lineJoin = g.lineCap = 'round';
  g.strokeStyle = stil.l || '#17191C';
  g.lineWidth = (stil.lw || 5) / k;
  for (const [rolle, d] of DINGE[name] || (() => { throw new Error(`Ding fehlt: ${name}`); })()) {
    const p = pfad(d), f = stil[rolle] ?? stil.a;
    if (rolle !== 'l' && f) { g.fillStyle = f; g.fill(p); }
    if (stil.lw !== 0) { if (rolle === 'l') g.lineWidth = (stil.fein || (stil.lw || 5) * .7) / k; g.stroke(p); g.lineWidth = (stil.lw || 5) / k; }
  }
  g.restore();
}

/**
 * Zeichen aus dem Plan malen: { text } | { pfade: [d …], feld: 16 | 100, linie: true } (zeichen.js, fuerLeinwand).
 * (x, y) ist die Mitte, groesse die Kantenlänge.
 */
export function zeichen(F, z, x, y, groesse, farbe, { ziel = F.g, lw = 6, schrift = {} } = {}) {
  const g = ziel;
  if (z.text) { const px = F.passend(z.text, groesse * .8, groesse * 1.5, { g: 800, ...schrift }); F.text(z.text, x, y + px * .35, px, { g: 800, ...schrift, an: 'm', f: farbe, ziel }); return; }
  const k = groesse / z.feld;
  g.save();
  g.translate(x - groesse / 2, y - groesse / 2); g.scale(k, k);
  g.fillStyle = g.strokeStyle = farbe; g.lineJoin = g.lineCap = 'round'; g.lineWidth = lw / k;
  for (const d of z.pfade) z.linie ? g.stroke(pfad(d)) : g.fill(pfad(d.replace(/^!/, '')), d.startsWith('!') ? 'evenodd' : 'nonzero');
  g.restore();
}
