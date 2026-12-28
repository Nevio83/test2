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
  pommes: [['a', 'M30 2H44V96H30Z'], ['l', 'M44 2L56 8V100L44 96']],
  handy: [['a', 'M28 3H72Q80 3 80 11V89Q80 97 72 97H28Q20 97 20 89V11Q20 3 28 3Z'], ['h', 'M27 12H73V86H27Z'], ['l', 'M44 91.5H56']],
  laptop: [['a', 'M20 16H80Q84 16 84 20V66H16V20Q16 16 20 16Z'], ['h', 'M23 23H77V60H23Z'], ['b', 'M4 66H96L88 78H12Z']],
  kabel: [['l', 'M50 98V72'], ['a', 'M33 34H67V62Q67 72 57 72H43Q33 72 33 62Z'], ['b', 'M41 10H59V34H41Z']],
  stecker: [['l', 'M50 98V76'], ['b', 'M36 10H43V34H36Z'], ['b', 'M57 10H64V34H57Z'], ['a', 'M24 34H76V62Q76 76 62 76H38Q24 76 24 62Z']],
  steckdose: [['a', 'M12 6H88Q94 6 94 12V88Q94 94 88 94H12Q6 94 6 88V12Q6 6 12 6Z'], ['h', kreis(50, 50, 31)], ['c', kreis(38, 50, 4)], ['c', kreis(62, 50, 4)]],
  buchse: [['a', 'M6 22H94V78H6Z'], ['h', 'M18 36H82V64H18Z'], ['c', 'M18 36H82V47H18Z']],
  brille: [['l', 'M7 47L1 36M93 47L99 36M45 49Q50 43 55 49'], ['h', kreis(26, 52, 19)], ['h', kreis(74, 52, 19)], ['l', 'M16 50Q19 41 28 41M64 50Q67 41 76 41']],
  zucker: [['a', 'M50 10L88 30V70L50 90L12 70V30Z'], ['h', 'M50 10L88 30L50 50L12 30Z'], ['l', 'M50 50V90']],
  perlen: [['a', kreis(30, 64, 19)], ['a', kreis(70, 68, 19)], ['a', kreis(52, 30, 19)], ['l', 'M20 60Q22 52 30 51M60 64Q62 56 70 55M42 26Q44 18 52 17']],
  scheibe: [['a', 'M4 50A46 17 0 0 1 96 50A46 17 0 0 1 4 50Z'], ['l', 'M22 47A29 8 0 0 1 78 47']],
  eimer: [['l', 'M13 28Q50 -16 87 28'], ['a', 'M12 28H88L78 94H22Z'], ['h', 'M12 28A38 9 0 0 1 88 28A38 9 0 0 1 12 28Z']],
  flasche: [['b', 'M42 3H58V16H42Z'], ['a', 'M42 16H58V30Q74 38 74 54V97H26V54Q26 38 42 30Z'], ['h', 'M26 60H74V82H26Z']],
  glas: [['b', 'M28 8H72V24H28Z'], ['a', 'M24 24H76V94H24Z'], ['h', 'M24 46H76V74H24Z']],
  holz: [['a', 'M10 30H36V18H60V30H90V54H76V72H90V88H10V66H24V46H10Z'], ['l', 'M18 38H40M52 40H80M34 80H66']],
  fuss: [['a', 'M38 95Q25 92 28 74Q30 59 26 46Q24 30 41 28Q59 27 61 46Q62 61 57 76Q54 95 38 95Z'], ['a', kreis(30, 17, 8.5)], ['a', kreis(45, 13, 6.5)], ['a', kreis(57, 17, 5.5)], ['a', kreis(66, 24, 4.5)]],
  kamm: [['l', 'M14 46V86M26 46V86M38 46V86M50 46V86M62 46V86M74 46V86M86 46V86'], ['a', 'M8 22H92V48H8Z']],
  gitter: [['a', 'M3 12H97V88H3Z'], ['l', 'M11 25H89M11 37.5H89M11 50H89M11 62.5H89M11 75H89']],
  fleck: [['a', 'M16 52Q8 34 26 30Q32 12 52 20Q72 10 80 30Q98 38 88 56Q92 78 70 78Q56 94 40 82Q18 84 16 52Z'], ['l', 'M34 44Q42 36 52 40M58 62Q66 58 70 50']],
  hemd: [['a', 'M32 6Q50 20 68 6L98 24L89 47L79 42V97H21V42L11 47L2 24Z'], ['l', 'M32 6L43 33L50 19L57 33L68 6M50 24V97M50 48h.1M50 66h.1M50 84h.1']],
  empfaenger: [['b', 'M42 5H58V26H42Z'], ['a', 'M26 26H74V88Q74 94 68 94H32Q26 94 26 88Z'], ['c', kreis(50, 50, 4)]],
  futter: [['b', 'M42 56H58V74H42Z'], ['a', 'M20 2H80V34L66 60H34L20 34Z'], ['l', 'M20 18H80M35 34L40 60M50 34V60M65 34L60 60']],
  watte: [['b', 'M46.5 54H53.5L52 99H48Z'], ['a', 'M22 45Q7 35 19 22Q23 6 42 10Q58 -1 71 14Q91 17 85 35Q91 53 70 57Q56 69 42 61Q22 63 22 45Z'], ['l', 'M33 33Q42 24 51 31M56 43Q64 36 71 41']],
  fenster: [['a', 'M3 3H97V97H3Z'], ['h', 'M9 9H47V91H9Z'], ['h', 'M53 9H91V91H53Z'], ['l', 'M16 40L34 18M60 80L80 56']],
  schrank: [['a', 'M2 4H98V96H2Z'], ['h', 'M8 10H92V90H8Z'], ['l', 'M8 50H92']],
  kapsel: [['a', 'M24 26H76L68 84H32Z'], ['b', 'M16 14H84V28H16Z'], ['l', 'M36 40L40 72M50 40V72M64 40L60 72']],
  tasse: [['l', 'M76 44Q95 44 95 57Q95 71 74 71'], ['a', 'M18 32H78V68Q78 90 58 90H38Q18 90 18 68Z'], ['h', 'M18 32A30 8 0 0 1 78 32A30 8 0 0 1 18 32Z']],
  platte: [['a', 'M2 26H98V74H2Z'], ['l', 'M9 36H91']],
  mond: [['a', 'M62 8A44 44 0 1 0 92 62A36 36 0 0 1 62 8Z']],
  flocke: [['l', 'M50 6V94M12 28L88 72M12 72L88 28M50 24L39 13M50 24L61 13M50 76L39 87M50 76L61 87M28 37L13 41M28 37L24 22M72 63L87 59M72 63L76 78M28 63L13 59M28 63L24 78M72 37L87 41M72 37L76 22']],
  ecke: [['l', 'M50 2V74L4 98M50 74L96 98']]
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
