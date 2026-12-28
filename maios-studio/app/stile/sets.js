// Zusammenstellungen für Stile, die mehrere Produkte zeigen, und ein kurzer Satz je Produkt („Nr. 4 braucht keinen Strom“).

const { zeigbar } = require('./hilfen.js');

/** wort = Pille oben, hook = Einstieg im Katalog, kopf = Zeilen der Zähl-Liste, fuer = „Drei Rätsel aus …“ */
const SETS = [
  { id: 'kueche', wort: 'Küchenhelfer', hook: 'Helfer für deine Küche.', kopf: ['Helfer', 'für deine', 'Küche'], ids: [76, 77, 85, 86, 92, 116, 120] },
  { id: 'auto', wort: 'Autozubehör', hook: 'Helfer für dein Auto.', kopf: ['Helfer', 'für dein', 'Auto'], ids: [62, 63, 61, 105, 93, 111, 78] },
  { id: 'bad', wort: 'Fürs Bad', hook: 'Dinge für dein Bad.', kopf: ['Dinge', 'für dein', 'Bad'], ids: [117, 84, 57, 98, 81, 59, 99, 90, 60] },
  { id: 'schreibtisch', wort: 'Schreibtisch', hook: 'Helfer am Schreibtisch.', kopf: ['Helfer', 'für den', 'Schreibtisch'], ids: [118, 71, 95, 65, 68, 69, 96] },
  { id: 'unterwegs', wort: 'Unterwegs', hook: 'Dinge für unterwegs.', kopf: ['Dinge', 'für', 'unterwegs'], ids: [97, 86, 113, 96, 103, 84, 81, 63] },
  { id: 'licht', wort: 'Lampen', hook: 'Lichter für zuhause.', kopf: ['Lichter', 'für', 'zuhause'], ids: [83, 87, 113, 78, 114, 95] },
  { id: 'geschenke', wort: 'Geschenkideen', hook: 'Ideen zum Verschenken.', kopf: ['Ideen', 'zum', 'Verschenken'], ids: [107, 83, 120, 58, 108, 87, 92, 112] },
  { id: 'werkstatt', wort: 'Werkstatt', hook: 'Helfer für die Werkstatt.', kopf: ['Helfer', 'für die', 'Werkstatt'], ids: [110, 78, 111, 119, 93, 63] },
  { id: 'putzen', wort: 'Putzhelfer', hook: 'Helfer beim Putzen.', kopf: ['Helfer', 'beim', 'Putzen'], ids: [56, 100, 101, 119, 91, 93] },
  { id: 'akku', wort: 'Laden', hook: 'Dinge gegen leere Akkus.', kopf: ['Dinge', 'gegen', 'leere Akkus'], ids: [96, 65, 68, 97, 62] },
  { id: 'dich', wort: 'Nur für dich', hook: 'Dinge nur für dich.', kopf: ['Dinge', 'nur für', 'dich'], ids: [58, 106, 59, 81, 115, 99] }
];

/** Was das Produkt in drei, vier Worten kann. Passt hinter „Nr. 4 …“ und hinter „Der Dampfreiniger …“. */
const KANN = {
  56: 'macht ordentlich Dampf', 57: 'zählt beim Putzen mit', 58: 'passt in jede Tasche', 59: 'zeigt sieben Werte', 60: 'zieht feine Konturen', 61: 'spart dir das Kabel', 62: 'greift von selbst zu',
  63: 'stoppt von selbst', 65: 'ist flach wie ein Heft', 68: 'lädt sieben Geräte', 69: 'hat vier Antennen', 71: 'hat sieben Stufen', 76: 'schützt deine Finger', 77: 'wiegt aufs Gramm genau',
  78: 'hält am Magnetfuß', 80: 'hat keine Flügel', 81: 'klappt sich klein', 83: 'malt Wellen an die Wand', 84: 'braucht kein Kabel', 85: 'kann sprühen und gießen', 86: 'braucht keinen Strom',
  87: 'macht Flaschen zu Lampen', 90: 'putzt in zwei Modi', 91: 'badet deine Brille', 92: 'zeigt dir die Temperatur', 93: 'braucht keine Steckdose', 95: 'vergrößert zehnfach', 96: 'lädt drei Geräte',
  97: 'steckt direkt am Handy', 98: 'rasiert nass und trocken', 99: 'darf mit ins Wasser', 100: 'putzt die Fenster allein', 101: 'sprüht und saugt', 103: 'koppelt sich von selbst', 105: 'spart dir das Kratzen',
  106: 'passt in eine Tasche', 107: 'baust du selbst', 108: 'baust du selbst', 110: 'kommt mit Koffer', 111: 'poliert ohne Kabel', 112: 'beschäftigt deine Katze', 113: 'lässt die Hände frei',
  114: 'macht aus dem Keller eine Party', 115: 'bringt alles mit', 116: 'kommt dir entgegen', 117: 'braucht kein Bohrloch', 118: 'schafft Platz am Tisch', 119: 'kommt mit 28 Teilen', 120: 'macht Zuckerwatte'
};

/**
 * Set und Reihenfolge: mit gewählten Produkten eines, in dem alle vorkommen, sonst reihum. Das Gewählte ist immer dabei, der Rest wird
 * passend dazugewürfelt.
 */
function auswahl({ p, ps, z, wahl, alle, inhalte }, anzahl, erlaubt = () => true) {
  const mein = ps.slice(0, anzahl), hat = (id) => mein.some((q) => q.id === id), da = zeigbar({ ps, alle, inhalte }), gut = (id) => da(id) && (hat(id) || erlaubt(id));
  const passend = SETS.map((s) => ({ ...s, ids: s.ids.filter(gut) })).filter((s) => s.ids.length >= anzahl && mein.every((q) => s.ids.includes(q.id)));
  if (!passend.length) {                                           // kein Set passt: gemischt, die eigene Kategorie zuerst
    const nah = (q) => (p && q.category === p.category ? 0 : 1), rest = z.mische([...alle.values()].filter((q) => gut(q.id) && !hat(q.id))).sort((a, b) => nah(a) - nah(b));
    return { id: 'gemischt', wort: 'Für zuhause', hook: 'Dinge für zuhause.', kopf: ['Dinge', 'für dein', 'Zuhause'], ps: [...mein, ...rest].slice(0, anzahl) };
  }
  const s = wahl('set', passend), rest = z.mische(s.ids.filter((id) => !hat(id))).slice(0, anzahl - mein.length);
  return { ...s, ps: (mein.length > 1 ? [...mein.map((q) => q.id), ...rest] : z.mische([...mein.map((q) => q.id), ...rest])).map((id) => alle.get(id)) };
}

module.exports = { SETS, KANN, auswahl };
