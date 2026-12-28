// Regie: was an diesem Video anders ist als am vorigen. Texte wechseln mit jedem Video eines Produkts; Farben, Musik und Kulisse
// mit jedem Video eines Stils. Das erste Video zeigt den Stil so, wie er im Menü zu sehen ist, danach wird gezogen wie von einem
// gemischten Stapel: Nichts kommt zweimal hintereinander, und erst wenn alle Karten dran waren, wird neu gemischt.
// Was sich der Nutzer wünscht, geht vor.

const mehr = require('./mehr.js');
const { wuerfel, TEMPO } = require('./hilfen.js');

const salz = (s) => [...s].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) | 0, 7) >>> 0;

/** Welche von k Karten beim n-ten Mal (ab 0) dran ist. */
function wechsel(n, k, name = '') {
  if (k < 3 || n < 1) return k < 2 ? 0 : n % k;
  const s = salz(name) % 1e6;
  // Der erste Stapel ist ohne die Karte vom ersten Video. Was zuletzt lag, darf nicht gleich wieder oben liegen.
  const stapel = (nr) => { const l = wuerfel(s * 97 + nr * 7919 + k).mische([...Array(k).keys()].slice(nr ? 0 : 1)); if (nr && l[0] === stapel(nr - 1).at(-1)) [l[0], l[1]] = [l[1], l[0]]; return l; };
  return n < k ? stapel(0)[n - 1] : stapel(Math.floor(n / k))[n % k];
}

/** Reihenfolgen für vier Angaben; jede darf einmal vorne stehen. */
const FOLGEN = [[0, 1, 2, 3], [2, 0, 3, 1], [1, 3, 0, 2], [3, 2, 1, 0], [0, 2, 3, 1], [1, 0, 2, 3]];

/** Teilt einen Satz in n etwa gleich lange Zeilen. */
function teile(satz, n) {
  const zeilen = [''];
  for (const w of satz.split(' ')) {
    const i = zeilen.length - 1, bisher = zeilen.join(' ').length, soll = satz.length / n * (i + 1);
    if (zeilen[i] && i < n - 1 && bisher + w.length / 2 > soll) zeilen.push(w); else zeilen[i] = `${zeilen[i]} ${w}`.trim();
  }
  return zeilen;
}

/** Für Vorlagen, die nur zwei Zeilen zeigen: Was mehr hat, wird neu geteilt, damit kein Wort verloren geht. */
const zweizeiler = (text) => { const l = text.split('|'); return l.length < 3 ? l : teile(l.join(' '), 2); };

/**
 * Was der Nutzer selbst schreibt. Wo der Film mehrere Zeilen zeigt, bricht ein Zeilenumbruch auch dort um, und lange Einzeiler teilt die
 * App in etwa gleich lange; sonst bleibt alles in einer Zeile. zeilen(Länge) sagt, in wie viele.
 */
function eigenerText(roh, mehrzeilig = true, zeilen = (n) => (n > 52 ? 3 : n > 24 ? 2 : 1)) {
  const t = String(roh).replace(/[<>]/g, '');                     // die Vorlagen lesen Texte als HTML
  if (!mehrzeilig) return t.replace(/[\s|]+/g, ' ').trim();
  const s = t.replace(/\s*(?:\n|\|)\s*/g, '|').replace(/[ \t]+/g, ' ').replace(/^\||\|$/g, '').trim();
  return s.includes('|') ? s : teile(s, Math.min(zeilen(s.length), s.split(' ').length)).join('|');
}

/**
 * folge = { stil, produkt }: das wievielte Video dieses Stils und dieses Produkts es ist, ab 1.
 * wunsch = { texte: { haken: '…' }, farbe, musik, tempo, … }, alles freiwillig.
 */
function regie({ stil, p, i, folge, wunsch = {} }) {
  const texte = new Map(), eigen = wunsch.texte || {};
  const wahl = (name, liste, von = 'stil') => liste[wechsel(folge[von] - 1, liste.length, `${von === 'stil' ? stil : p.id}:${name}`)];
  /** Text für den Film; merkt sich, was benutzt wurde, damit man es im Drehbuch ändern kann. */
  const text = (name, vorgabe, zeilen) => {
    if (!texte.has(name)) texte.set(name, { text: eigen[name] ? eigenerText(eigen[name], name === 'haken' || vorgabe.includes('|'), zeilen) : vorgabe, vorgabe });
    return texte.get(name).text;
  };
  const offen = (name, liste) => liste.reduce((l, s, n) => Object.defineProperty(l, n, { enumerable: true, get: () => text(`${name}${n + 1}`, s) }), Object.defineProperty([], 'roh', { value: liste }));
  /** Musikstück: das gewünschte, sonst eins von denen, die zum Stil passen. Nach ihrem Takt wird geschnitten, ein Wunsch nach mehr oder weniger Tempo sucht deshalb hier aus. */
  const stueck = (...liste) => {
    if (TEMPO[wunsch.musik]) return wunsch.musik;
    const soll = { ruhig: ([a, b]) => b <= 104 && a !== 'mittelalter', flott: ([a, b]) => b >= 112 && !['konsole', 'stummfilm'].includes(a) }[wunsch.tempo], gut = soll && Object.entries(TEMPO).filter(soll).map(([n]) => n);
    if (!gut) return wahl('musik', liste);
    const eigene = liste.filter((n) => gut.includes(n));
    return wahl('musik', eigene.length > 1 ? eigene : [...new Set([...eigene, ...gut])]);
  };

  let inhalt = i, haken = [];
  if (i) {
    const m = mehr[p.id] || { hooks: [], akten: [], sagt: [] };
    haken = [...i.hooks, ...m.hooks];
    const folgeFakten = wahl('fakten', FOLGEN, 'produkt'), akte = wahl('akte', [i.akte, ...m.akten], 'produkt');
    inhalt = {
      ...i, hooks: haken, fest: i, geschichte: akte, akte: offen('akte', akte), sagt: offen('sagt', wahl('sagt', [i.sagt, ...m.sagt], 'produkt')),
      fakten: offen('fakt', folgeFakten.map((n) => i.fakten[n])), zahlen: wahl('zahlen', [[0, 1, 2], [1, 2, 0], [2, 0, 1]], 'produkt').map((n) => i.zahlen[n])
    };
  }
  return { inhalt, wahl, text, texte, stueck, haken: () => text('haken', wahl('haken', haken, 'produkt')) };
}

module.exports = { regie, wechsel, eigenerText, zweizeiler };
