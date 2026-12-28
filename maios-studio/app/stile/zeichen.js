// Zeichen für Karten, Schilder und Pläne. Die meisten stammen aus Bootstrap Icons (liegt im Shop unter schriften/),
// was dort fehlt, ist hier als Linie in einem Feld von 100 × 100 gezeichnet.

const fs = require('node:fs');
const path = require('node:path');
const { WURZEL } = require('../kern/pfade.js');

const kreis = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

const EIGENE = {
  auto: ['M6 74V62Q6 58 11 57L24 55L35 40Q38 36 44 36H64Q70 36 74 40L86 55L91 57Q96 59 96 64V74H87M69 74H35M17 74H6', kreis(26, 74, 9), kreis(78, 74, 9), 'M34 55H72M53 36V55'],
  motorrad: [kreis(20, 70, 14), kreis(80, 70, 14), 'M20 70L38 50H62L80 70M38 50Q46 36 60 41L68 50M66 28L80 70M58 28H70M16 46H32M42 70H56L62 50'],
  fahrrad: [kreis(24, 68, 18), kreis(76, 68, 18), 'M24 68L40 40H66L76 68M40 40L50 68H24M50 68L66 40L62 28H73M33 33H46M38 33L40 40'],
  ball: [kreis(50, 50, 36), 'M50 36L63 46L58 61H42L37 46Z', 'M50 36V14M63 46L84 39M58 61L71 79M42 61L29 79M37 46L16 39'],
  backofen: ['M16 12H84V88H16Z', 'M16 32H84', 'M28 44H72V76H28Z', 'M28 22h.1M43 22h.1M57 22h.1M72 22h.1', 'M41 67q-5 -6 0 -12M50 67q-5 -6 0 -12M59 67q-5 -6 0 -12'],
  gabel: ['M30 12V44Q30 58 44 58H56Q70 58 70 44V12', 'M50 58V88', 'M38 88H62'],
  pommes: ['M24 48L32 90H68L76 48Q50 60 24 48Z', 'M32 49V20H42V52', 'M46 53V12H55V53', 'M60 52V22H69V49'],
  zelt: ['M50 16L10 84H90Z', 'M50 44L34 84M50 44L66 84', 'M50 16L44 8M50 16L56 8'],
  topf: ['M18 42H82V74Q82 86 70 86H30Q18 86 18 74Z', 'M8 52H18M82 52H92', 'M14 34H86', 'M50 34V26', 'M36 20q-5 -6 0 -12M64 20q-5 -6 0 -12'],
  sofa: ['M20 44V34Q20 24 30 24H70Q80 24 80 34V44', 'M10 52Q10 44 18 44Q26 44 26 52V60H74V52Q74 44 82 44Q90 44 90 52V76H10Z', 'M20 76V84M80 76V84', 'M50 24V60'],
  salat: ['M12 52H88Q86 84 62 86H38Q14 84 12 52Z', 'M24 52Q18 34 34 32Q38 18 52 26Q68 18 72 34Q84 38 76 52', 'M40 52Q40 42 48 38M60 52Q62 44 56 36'],
  schale: ['M12 40H88Q86 78 62 80H38Q14 78 12 40Z', 'M32 89H68'],
  spatel: ['M22 90L12 80L56 38L64 46Z', 'M56 38L70 14Q79 6 88 15Q94 25 84 32L64 46'],
  spiegel: ['M34 24H70Q86 24 86 40V48Q86 64 70 64H34Q18 64 18 48V40Q18 24 34 24Z', 'M60 64L72 84H88', 'M32 44L44 34'],
  nase: ['M58 10Q52 40 32 62Q26 75 41 77Q48 86 59 79Q73 81 74 68'],
  gebiss: ['M14 40Q50 14 86 40Q90 62 74 68Q50 48 26 68Q10 62 14 40Z', 'M31 33V60M44 28V52M56 28V52M69 33V60'],
  zahn: ['M28 14Q50 24 72 14Q90 18 84 44Q78 60 74 82Q70 92 64 80Q60 60 50 60Q40 60 36 80Q30 92 26 82Q22 60 16 44Q10 18 28 14Z'],
  katze: ['M22 40L18 12L38 26H62L82 12L78 40Q88 78 50 86Q12 78 22 40Z', 'M38 48v.1M62 48v.1', 'M46 60H54L50 65ZM50 65Q46 74 39 70M50 65Q54 74 61 70', 'M12 56L30 58M12 68L30 65M88 56L70 58M88 68L70 65']
};

let nummern = null;
/** Schriftzeichen eines Bootstrap-Icons, damit es auch auf der Zeichenfläche geht. */
function nummer(name) {
  if (!nummern) {
    nummern = new Map();
    const css = fs.readFileSync(path.join(WURZEL, 'schriften', 'bootstrap-icons', 'bootstrap-icons.min.css'), 'utf8');
    for (const [, n, c] of css.matchAll(/\.(bi-[a-z0-9-]+)::before\{content:"\\([0-9a-f]+)"/g)) nummern.set(n, String.fromCodePoint(parseInt(c, 16)));
  }
  return nummern.get(name) || null;
}

/** Zeichen in der Form, die die Vorlagen verstehen: { text } | { bi } | { linien }. */
function zeichen(name) {
  if (name.startsWith('#')) return { text: name.slice(1) };
  if (EIGENE[name]) return { linien: EIGENE[name] };
  const bi = nummer(name);
  if (!bi) throw new Error(`Zeichen fehlt: ${name}`);
  return { bi };
}

/** Dasselbe als Umrisse für die Leinwand-Stile: { text } | { pfade, feld, linie }. */
function umrisse(name) {
  if (name.startsWith('#')) return { text: name.slice(1) };
  if (EIGENE[name]) return { pfade: EIGENE[name], feld: 100, linie: true };
  const pfade = require('./zeichenpfade.json')[name.replace(/^bi-/, '')];
  if (!pfade) throw new Error(`Zeichen fehlt: ${name}`);
  return { pfade, feld: 16 };
}

/** Welches Zeichen zu einer Angabe aus products.json passt; die erste Regel gewinnt. Namen wie in wennfragen.js. */
const ANGABEN = [
  [/ohne strom|knopfdruck|von hand/i, 'hand-index-thumb'], [/zieldruck|psi/i, 'speedometer2'], [/vergrößer|zoom/i, 'search'], [/anzeige 0/i, 'battery-full'], [/\d ?m\b(?!.*kabel)/i, 'rulers'], [/ohne (kleber|bohren|werkzeug)|kinder|hüllen|schutz|sicher|stabil|gehärtet|fixierung/i, 'shield-check'], [/usb/i, 'usb-c'], [/akku|mah|laden|ladekabel/i, 'battery-charging'],
  [/stecker|steckdose|kabel/i, 'plug'], [/magnet/i, 'magnet'], [/leise/i, 'feather'], [/ipx|ip44|wasserdicht|nass|sprüh|\bml\b|\d l\b|tank|einfüll/i, 'droplet'], [/heiz|warm|thermo|wärm/i, 'thermometer-half'],
  [/timer|minute|stunde|zeit|jahre/i, 'stopwatch'], [/led|licht|leucht|farb|dimm|rot,/i, 'lightbulb'], [/wlan|ghz|bluetooth|antenne|koppeln|wps/i, 'wifi'], [/carplay|\bapp\b|iphone|format/i, 'phone'],
  [/bildschirme/i, 'display'], [/stufe|modi|tara/i, 'sliders'], [/\bw\b|\bpa\b|\bnm\b|motor|ionen/i, 'lightning-charge'], [/\bkg\b|wiegt|1-g/i, 'speedometer2'], [/\d ?(cm|mm|m)\b|zoll|höhe|boden bis/i, 'rulers'], [/dreh|klapp|knick|neig|faltbar|wechsel|-in-1/i, 'arrow-repeat'],
  [/reise|tasche|koffer|drinnen/i, 'suitcase2'], [/geräte/i, 'phone'], [/knopf|taste|hand|automatisch|fernbedienung|stoppt/i, 'hand-index-thumb'], [/katze/i, '#katze'], [/klinge|kämme|rasur|konturen/i, 'scissors'],
  [/bausatz|lok|teil|set\b|aufsätze|zubehör|scheiben|bürste|köpfe|stäbe|spatel|perlen|schlaufen|beine|ablagen|flügel|schale/i, 'puzzle'], [/stahl|metall|alu|glas|holz|nylon|tischuhr/i, 'gem']
];
const fuerAngabe = (text) => (ANGABEN.find(([r]) => r.test(text)) || [0, 'check-circle'])[1];

module.exports = { EIGENE, zeichen, umrisse, fuerAngabe };
