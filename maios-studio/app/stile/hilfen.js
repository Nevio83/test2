// Gemeinsames Handwerkszeug für die Pläne der einzelnen Stile.

const fs = require('node:fs');
const path = require('node:path');
const { APP } = require('../kern/pfade.js');

const VERSAND = 'Versandkostenfrei in Deutschland', LINK = 'Link im Profil', PROFIL = 'Den Link findest du im Profil.';

/** Eigene Musikstücke in oberflaeche/musik und ihr Tempo. */
const TEMPO = { house: 124, pop: 120, druck: 140, nacht: 100, neugier: 112, edel: 76, ruhig: 88, lofi: 84, stummfilm: 132, konsole: 150, mittelalter: 104 };
const schlagVon = (stueck) => 60 / TEMPO[stueck];
const musik = (stueck, mehr = {}) => ({ stueck, ...mehr });

/** Zufall mit festem Startwert: Derselbe Auftrag ergibt denselben Film. */
function wuerfel(saat) {
  let s = (saat * 2654435761) >>> 0 || 1;
  const z = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  for (let i = 0; i < 6; i++) z();
  return Object.assign(z, {
    aus: (liste) => liste[Math.floor(z() * liste.length)],
    mische: (liste) => { const a = [...liste]; for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(z() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; }
  });
}

/** Wer in einem Film mit mehreren Produkten mitlaufen darf: lieferbar und im Shop zu kaufen. Selbst gewählte Produkte dürfen immer. */
const zeigbar = ({ ps = [], alle, inhalte }) => (id) => {
  const q = alle.get(id);
  return !!q && !!inhalte[id] && (ps.some((p) => p.id === id) || (q.inStock !== false && !q.fehltImShop));
};

const preis = (p) => `${p.price.toFixed(2).replace('.', ',')} €`;
const ende = (p) => ({ name: p.name, preis: preis(p), versand: VERSAND, cta: LINK });
const freisteller = (id, farbe = 0) => `/freisteller/${id}${farbe ? `-${farbe}` : ''}.webp`;
const freistellerDatei = (id, farbe = 0) => path.join(APP, 'oberflaeche', 'produkte', `${id}${farbe ? `-${farbe}` : ''}.webp`);

/** Breite und Höhe einer WebP-Datei aus ihrem Kopf. */
function masse(datei) {
  const b = Buffer.alloc(32), h = fs.openSync(datei, 'r');
  try { fs.readSync(h, b, 0, 32, 0); } finally { fs.closeSync(h); }
  const art = b.toString('latin1', 12, 16);
  if (art === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (art === 'VP8L') { const n = b.readUInt32LE(21); return [1 + (n & 0x3fff), 1 + ((n >> 14) & 0x3fff)]; }
  if (art === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  throw new Error(`keine WebP-Datei: ${datei}`);
}

/** Farben eines Produkts, für die es einen eigenen Freisteller gibt: [{ name, nr }]. */
const farbenVon = (p) => (p.colors || []).map((c, nr) => ({ name: c.name, nr })).filter((f) => f.name && fs.existsSync(freistellerDatei(p.id, f.nr)));

/** Hook ohne Zeilenbruch, zum Sprechen und für Beschreibungen. */
const flach = (hook) => hook.replace(/\|/g, ' ').replace(/\*/g, '');

const ZAHL = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
/** Lieferzeit zum Vorlesen: „3-8 Werktage“ → „drei bis acht Werktagen“. */
const lieferzeit = (p) => p.shippingTime.replace(/(\d+)\s*[-–]\s*(\d+)\s*Werktage/, (_, a, b) => `${ZAHL[a]} bis ${ZAHL[b]} Werktagen`);

/** Aufrunden auf den nächsten Schlag. */
const aufSchlag = (t, schlag) => Math.ceil(t / schlag - 1e-6) * schlag;

/** Geschätzte Breite einer Textzeile in Inter 800. */
const ENG = /[iljtfrI.,:;'’!|·]/, WEIT = /[mwMWÄÖÜGOQDHNU%€@&]/;
const textBreite = (text, groesse) => [...text].reduce((s, c) => s + (ENG.test(c) ? .33 : WEIT.test(c) ? .78 : /[A-ZÄÖÜ0-9]/.test(c) ? .66 : c === ' ' ? .26 : .575), 0) * groesse;

/** Reiht Sätze an ihre Zeiten: [[ab, satz]…] → Sprachspur; ohne Stimme leer. */
const spur = (...paare) => paare.filter(([, satz]) => satz).map(([ab, satz]) => ({ ab, satz }));

module.exports = { zeigbar, spur, VERSAND, LINK, PROFIL, TEMPO, schlagVon, musik, wuerfel, preis, ende, freisteller, freistellerDatei, masse, flach, aufSchlag, textBreite, farbenVon, lieferzeit };
