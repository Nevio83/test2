// Geschichten: Puppenhaus, „Was wäre, wenn …“ und Wissen.

const { spur, schlagVon, ende, freisteller, freistellerDatei, masse, flach, PROFIL } = require('./hilfen.js');

const WENN = require('./wennfragen.js');
const PFADE = require('./zeichenpfade.json');
const { EIGENE } = require('./zeichen.js');
const { sinnbild } = require('./sinnbild.js');

const spot = (n) => `/Marketing/cgi/spot/${n}.html`, lang = (satz, sonst) => (satz ? satz.dauer : sonst);

/** Wo ein Produkt im Puppenhaus stehen kann und wie hoch es dort ist (Meter). Große Geräte stehen als Modell auf dem Tisch. */
const PLATZ = {
  56: ['kueche tisch', .3], 57: ['kommode', .26], 58: ['tisch kommode', .17], 59: ['kommode', .26], 60: ['kommode', .22], 61: ['schreibtisch tisch', .16], 62: ['schreibtisch kommode', .24], 63: ['tisch schreibtisch', .24],
  65: ['schreibtisch kommode', .11], 68: ['kommode schreibtisch', .22], 69: ['schreibtisch kommode', .26], 71: ['schreibtisch tisch', .19], 76: ['kueche tisch', .3], 77: ['kueche tisch', .2], 78: ['tisch schreibtisch', .36],
  80: ['kommode schreibtisch', .32], 81: ['kommode', .26], 83: ['tisch kommode', .26], 84: ['kommode', .3], 85: ['kueche tisch', .27], 86: ['kueche tisch', .3], 87: ['tisch kommode', .3], 90: ['kommode', .26],
  91: ['kommode schreibtisch', .2], 92: ['kueche tisch', .27], 93: ['tisch', .26], 95: ['schreibtisch', .4], 96: ['schreibtisch kommode', .22], 97: ['schreibtisch kommode', .18], 98: ['kommode', .24], 99: ['kommode', .26],
  100: ['tisch', .24], 101: ['tisch', .3], 103: ['schreibtisch tisch', .24], 105: ['tisch', .24], 106: ['kommode tisch', .24], 107: ['tisch kommode', .3], 108: ['tisch schreibtisch', .16], 110: ['tisch schreibtisch', .26],
  111: ['tisch', .24], 112: ['tisch kommode', .28], 113: ['kommode tisch', .2], 114: ['kommode tisch', .28], 115: ['kommode', .26], 116: ['kueche', .2], 117: ['kommode', .5], 118: ['schreibtisch', .36], 119: ['kueche tisch', .24], 120: ['kueche tisch', .3]
};

async function haus3d(x) {
  const { p, i, sage } = x, stueck = x.stueck('neugier', 'pop', 'lofi', 'house'), B = schlagVon(stueck), repeater = p.id === 69;
  // Der Repeater hat sein eigenes Modell an der Wand und dazu eine Geschichte, die es nur im Puppenhaus gibt
  const [roh, buero, stecken, wirkung] = repeater && x.wahl('art', [true, false, false, false], 'produkt')
    ? [['haken', 'Warum lädt das Büro nicht?'], ['akte2', 'Nur ein Balken WLAN.'], ['akte4', 'Einstecken. WPS-Taste drücken.'], ['akte5', 'Verstärkt schwaches WLAN.']].map(([n, t]) => x.text(n, t)) : [x.hook, i.akte[1], i.akte[3], i.akte[4]];
  const hook = flach(roh);
  const s = [await sage(hook), await sage(buero), await sage(i.sagt[0]), await sage(i.sagt[1]), await sage(PROFIL)], N = [5, 3, 3, 3, 3], schlaege = (sek) => Math.ceil((sek + .35) / B);
  if (s[0]) {
    N[0] = Math.max(5, schlaege(s[0].dauer)); N[1] = Math.max(3, schlaege(s[1].dauer)); N[4] = Math.max(3, schlaege(s[3].dauer));
    const beide = Math.max(6, schlaege(s[2].dauer)); N[2] = Math.floor(beide / 2); N[3] = beide - N[2];
  }
  const ab = N.reduce((l, n) => [...l, l[l.length - 1] + n * B], [0]), kurz = i.fakten.roh.map((f, n) => n).filter((n) => i.fakten.roh[n].length <= 24);
  const eigen = repeater
    ? { foto: '/produkt bilder/WLAN-Repeater Dual-Band.jpg', fotoAusschnitt: [448, 600, 765, 1042], kartenFoto: [350, 50, 900, 1065], texte: { hook, buero, stecken, wirkung, daten: '2,4 + 5 GHz · vier Antennen' } }
    : (() => {
      const [w, h] = masse(freistellerDatei(p.id)), ort = x.wahl('ort', PLATZ[p.id][0].split(' '), 'produkt'), hoehe = Math.min(PLATZ[p.id][1], .46 * h / w);
      return { aufsteller: { bild: freisteller(p.id), hoehe, breite: hoehe * w / h, ort }, texte: { hook, buero, stecken, wirkung, daten: kurz.length > 1 && (i.fakten.roh[kurz[0]] + i.fakten.roh[kurz[1]]).length < 34 ? `${i.fakten[kurz[0]]} · ${i.fakten[kurz[1]]}` : i.fakten[0] } };
    })();
  return {
    vorlage: spot('haus3d'), musik: { stueck }, titelbild: 2.2, klangDb: 4, hook,
    cfg: { produktId: p.id, produktwort: i.wort, schlag: B, schlaege: N, ...eigen, ende: { ...ende(p), dauer: Math.max(3, lang(s[4], 0) + 1.6) } },
    sprache: spur([.12, s[0]], [ab[1] + .15, s[1]], [ab[2] + .15, s[2]], [ab[4] + .15, s[3]], [ab[5] + .8, s[4]])
  };
}

const gross = (s) => s[0].toUpperCase() + s.slice(1), betont = (s) => s.replace(/\*([^*]+)\*/g, (_, w) => w.split(' ').map((x) => `*${x}*`).join(' '));
const pfade = (name) => (name.startsWith('#') ? { feld: 100, strich: true, d: EIGENE[name.slice(1)] } : { feld: 16, d: PFADE[name] });

/** Zahl mit kurzer Einheit steht groß zusammen („1000 W“), eine lange Einheit rutscht in den Satz darüber („Aufsätze zum Wechseln“). */
function zahlSzene([zahl, einheit, wofuer]) {
  const kurz = einheit.length <= 3 || einheit === '-fach';
  return kurz ? { wert: einheit.startsWith('-') ? zahl + einheit : `${zahl} ${einheit}`.trim(), unter: gross(wofuer) } : { wert: zahl, unter: `${einheit}${/^[A-ZÄÖÜ]/.test(wofuer) ? ':' : ''} ${wofuer}` };
}

async function wasweare(x) {
  const { p, i, sage } = x, stueck = x.stueck('neugier', 'lofi', 'nacht', 'pop'), B = schlagVon(stueck), W = WENN[p.id], hook = flach(x.hook), [w, h] = masse(freistellerDatei(p.id)), fest = i.fest;
  const frage = x.text('frage', `${x.wahl('wenn', ['Was wäre, wenn', 'Und was, wenn', 'Was ist, wenn'])} ${W.frage}?`);
  // Die Sätze aus inhalte.js haben ihr Zeichen von Hand, zu allen anderen sucht sinnbild.js eins
  const bild = (satz, vorgabe, n, rolle) => (satz === vorgabe ? W.zeichen[n] : sinnbild(satz, rolle));
  const Z = [bild(hook, flach(fest.hooks[0]), 0, 'haken'), ...['lage', 'problem', 'notloesung'].map((rolle, n) => bild(i.akte[n], fest.akte[n], n + 1, rolle)), W.zeichen[4], ...i.zahlen.map((z) => W.zeichen[5 + fest.zahlen.indexOf(z)])].map(pfade);
  const saetze = [hook, `${i.akte[0]} ${i.akte[1]}`, i.akte[2], frage.replace(/\*/g, ''), i.sagt[0], i.sagt[1], PROFIL], s = [];
  for (const satz of saetze) s.push(await sage(satz));
  const S = (sek, mindest) => Math.max(mindest, Math.ceil((sek + .3) / B));
  // Schläge je Szene: Hook · Lage · Problem · Notlösung · Frage · drei Zahlen
  const N = s[0] ? (() => { const lage = S(s[1].dauer, 6), zahlen = S(s[4].dauer + s[5].dauer + .25, 9), a = Math.round(lage * i.akte[0].length / (i.akte[0].length + i.akte[1].length)), d = Math.floor(zahlen / 3);
    return [S(s[0].dauer, 5), Math.max(2, Math.min(lage - 2, a)), 0, S(s[2].dauer, 3), S(s[3].dauer, 4), d, d, zahlen - 2 * d].map((n, k, l) => (k === 2 ? lage - l[1] : n)); })() : [5, 3, 3, 3, 4, 3, 3, 3];
  const ab = N.reduce((l, n) => [...l, l[l.length - 1] + n * B], [0]), zeichen = (k, mehr) => ({ typ: 'zeichen', dauer: N[k] * B, pfade: Z[k], ...mehr });
  const hoch = h / w > 1.5, held = hoch ? { x: 200, y: 985, w: 560, h: 535 } : { x: 130, y: 970, w: 700, h: 520 };
  return {
    vorlage: spot('voll'), musik: { stueck }, titelbild: 1, klangDb: 4, hook,
    cfg: {
      produkt: p.id, wort: i.wort,
      szenen: [zeichen(0, { text: hook, gross: true, vorlauf: .8 }), zeichen(1, { text: i.akte[0], gross: true }), zeichen(2, { text: i.akte[1], gross: true }), zeichen(3, { text: i.akte[2], gross: true, streich: true }), zeichen(4, { text: betont(frage), gross: true }),
        ...i.zahlen.map((z, k) => zeichen(5 + k, zahlSzene(z))),
        { typ: 'ende', dauer: Math.max(2.8, lang(s[6], 0) + 1.1), wort: p.name, versatz: p.name.length > 26 ? 74 : 0, preis: ende(p).preis, link: ende(p).cta, hinweis: ende(p).versand, foto: freisteller(p.id), frei: true, held }]
    },
    sprache: spur([.12, s[0]], [ab[1] + .1, s[1]], [ab[3] + .1, s[2]], [ab[4] + .1, s[3]], [ab[5] + .1, s[4]], [ab[5] + .35 + lang(s[4], 0), s[5]], [ab[8] + .45, s[6]])
  };
}

module.exports = { haus3d, wasweare };
