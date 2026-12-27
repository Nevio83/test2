// Färbt die Farben eines Malers um: Jeder Farbwert im Quelltext wird im Farbkreis gedreht, Helligkeit und Kontrast bleiben.
// Gerechnet wird in OKLCH, weil dort gleiche Helligkeit auch gleich hell aussieht. Produktfotos sind Bilder und bleiben, wie sie sind.

const linear = (v) => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), gamma = (v) => (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055);

/** [r, g, b] in 0…255 → [Helligkeit, Buntheit, Farbton in Grad]. */
function oklch(farbe) {
  const [r, g, b] = farbe.map((v) => linear(v / 255));
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s;
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360];
}

/** Zurück nach [r, g, b]. Was der Bildschirm so bunt nicht zeigen kann, wird blasser, aber nicht heller oder dunkler. */
function rgb([L, C, h]) {
  const x = Math.cos(h * Math.PI / 180), y = Math.sin(h * Math.PI / 180);
  const probe = (c) => {
    const A = c * x, B = c * y, l = (L + .3963377774 * A + .2158037573 * B) ** 3, m = (L - .1055613458 * A - .0638541728 * B) ** 3, s = (L - .0894841775 * A - 1.291485548 * B) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
  };
  const passt = (f) => f.every((v) => v > -.0005 && v < 1.0005);
  let c = C;
  if (!passt(probe(C))) { let a = 0, b = C; for (let i = 0; i < 14; i++) { c = (a + b) / 2; if (passt(probe(c))) a = c; else b = c; } c = a; }
  return probe(c).map((v) => Math.round(255 * gamma(Math.max(0, Math.min(1, v)))));
}

/**
 * dreh: Grad im Farbkreis; toene: [Farbton, Buntheit] tönt Grau; grund: Farbton für fast schwarze und fast weiße Flächen, also für den Hintergrund;
 * kraft: Faktor für die Buntheit; ausser: Farben, die bleiben (Haut, Obst …).
 */
function umfaerber({ dreh = 0, kraft = 1, toene = null, grund = null, ausser = [] }) {
  const fest = new Set(ausser.map((f) => f.toUpperCase()));
  return (farbe) => {
    if (fest.has(hex(farbe))) return farbe;
    const [L, C, h] = oklch(farbe);
    if (grund !== null && C < .035 && L > .07 && L < .985 && (L < .36 || L > .86)) return rgb(L < .5 ? [L + .16 * (1 - L / .36), .06, grund] : [L - .03, .04, grund]);
    if (C < (toene ? .04 : .012)) return toene && L > .04 && L < .985 ? rgb([L, toene[1] * Math.min(1, 4 * L * (1 - L) + .15), toene[0]]) : farbe;
    return rgb([L, C * kraft, h + dreh]);
  };
}
const hex = (f) => `#${f.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;

/** Findet die Farbwerte in einem Quelltext: #RRGGBB, '#RGB', 0xRRGGBB, rgb(…), rgba(…) und '255,90,90' in Anführungszeichen. */
function faerbe(text, wie) {
  const um = umfaerber(wie), zahlen = (a, b, c) => [a, b, c].map(Number);
  return text
    .replace(/#([0-9a-f]{6})([0-9a-f]{2})?(?![0-9a-z])/gi, (_, f, a = '') => hex(um([0, 2, 4].map((n) => parseInt(f.slice(n, n + 2), 16)))) + a)
    .replace(/\b0x([0-9a-f]{6})\b/gi, (_, f) => `0x${hex(um([0, 2, 4].map((n) => parseInt(f.slice(n, n + 2), 16)))).slice(1)}`)
    .replace(/(['"`])#([0-9a-f]{3})\1/gi, (_, z, f) => z + hex(um([...f].map((c) => parseInt(c + c, 16)))) + z)
    .replace(/(rgba?\(\s*)(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/g, (_, vor, ...f) => vor + um(zahlen(...f)).join(','))
    .replace(/(['"`])(\d{1,3}),\s?(\d{1,3}),\s?(\d{1,3})(?=\1)/g, (_, z, ...f) => z + um(zahlen(...f)).join(','));
}

// Baukästen, aus denen Maler ganze Figuren und Räume holen: Sie bekommen dieselbe Farbe wie der Maler.
const BAUKASTEN = /^\/(Marketing\/cgi\/spot\/lib\/(zeichnung|pixel)|studio\/leinwand\/pixel)/;

/** Eine Datei unter pfad so ausliefern, wie ?ton= (JSON) es verlangt. */
function faerbeDatei(text, ton, pfad) {
  return faerbe(text, JSON.parse(ton)).replace(/(from\s*|import\()'([./][^']+\.js)'/g, (alles, vor, datei) => (BAUKASTEN.test(new URL(datei, `http://studio${pfad}`).pathname) ? `${vor}'${datei}?ton=${encodeURIComponent(ton)}'` : alles));
}

/** Dasselbe für die Angaben eines Plans. */
const faerbeCfg = (cfg, wie) => JSON.parse(faerbe(JSON.stringify(cfg), wie));

module.exports = { faerbe, faerbeDatei, faerbeCfg, oklch, rgb, hex };
