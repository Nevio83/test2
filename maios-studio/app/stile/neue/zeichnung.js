// Stile, die das Produkt aus seinem Foto neu zeichnen: Linie, Bauplan, Kupferstich und so weiter. Jeder geht mit jedem Produkt.
// Was in einem Stil erzählt wird, steht in geschichten.js; hier stehen Musik, Szenen und die Angaben, die nur ein Stil braucht.

const { PROFIL, freisteller, farbenVon } = require('../hilfen.js');
const { ARTIKEL, film, geschichte, erzaehlung } = require('./geruest.js');
const { umrisse, fuerAngabe } = require('../zeichen.js');
const WENN = require('../wennfragen.js');
const { geschichten, setzeEin } = require('./geschichten.js');

/**
 * Stil mit Geschichte: zeiten je Szene, dazu Musikstücke und Titelbild. mehr(g, x) ergänzt die Angaben für den Maler.
 * zeiten.da heißt, der Maler zeigt auch die Auflösung; fakten zählt die Angaben, die er zeigt.
 */
const erzaehlt = (stil, stueck, titelbild, { da, fakten, ...zeiten }, mehr = () => ({})) => (x) => {
  const g = geschichte(x, stil), { hook, szene, eigen } = g;
  return film(x, stil, { stueck, titelbild, hook, fakten, szenen: erzaehlung(x, g, zeiten), cfg: { hook, szene, eigen, ...(zeiten.lage && { lage: g.lage }), ...(da && { da: g.da }), ...mehr(g, x) } });
};
/** Zieht eine Kulisse; die, die zu diesem Produkt am besten passt, kommt zuerst. */
const kulisse = (x, liste, eigen) => x.wahl('kulisse', [...new Set([eigen, ...liste].filter(Boolean))]);

/** Eine Linie: erst raten lassen, dann auflösen. */
async function linie(x) {
  const { i, z, alle, inhalte } = x, wort = (q) => inhalte[q.id] && inhalte[q.id].wort;
  const andere = [...new Set(z.mische([...alle.values()].filter((q) => q.inStock !== false && wort(q) && wort(q) !== i.wort).map(wort)))].slice(0, 2);
  const antworten = z.mische([i.wort, ...andere]), hook = x.text('haken', x.wahl('geschichte', geschichten('one-line', i, x.p.id))[0]);
  return film(x, 'one-line', {
    stueck: ['ruhig', 'lofi', 'neugier', 'edel'], hook, titelbild: 5,
    szenen: [['haken', hook, 2.6], ['raten', antworten.map((a) => `${a}?`).join(' '), 3], ['eins', `${ARTIKEL[i.der]} ${i.wort}. ${i.sagt[0]}`, 3], ['zwei', i.sagt[1], 3], ['ende', PROFIL, 3.6]],
    cfg: { frage: hook, hook, antworten, da: `${ARTIKEL[i.der]} ${i.wort}` }
  });
}

/** Grundformen: Der Haken ist die Frage, was aus Kreis, Dreieck und Rechteck wird. */
const formen = (x) => {
  const [a, b] = x.wahl('geschichte', geschichten('bauhaus-shapes', x.i, x.p.id));
  const hook = x.text('haken', a), frage = x.text('lage', b);
  return film(x, 'bauhaus-shapes', {
    stueck: ['neugier', 'house', 'pop', 'lofi'], hook, titelbild: 5,
    szenen: [['haken', hook, 2.2], ['bau', frage, 2], ['eins', `${ARTIKEL[x.i.der]} ${x.i.wort}. ${x.i.sagt[0]}`, 3.2], ['zwei', x.i.sagt[1], 2.6], ['ende', PROFIL, 3.6]],
    cfg: { hook, frage }
  });
};
const popart = (x) => {
  const f = farbenVon(x.p).filter((c) => c.nr).map((c) => freisteller(x.p.id, c.nr)), g = geschichte(x, 'pop-art');
  return film(x, 'pop-art', { stueck: ['pop', 'house', 'druck'], titelbild: .6, szenen: erzaehlung(x, g, { haken: 2.6, eins: 3, zwei: 3.6 }), cfg: { fotos: [freisteller(x.p.id), ...f] } });
};
const bildschirm = (x) => {
  const g = geschichte(x, 'ascii-crt');
  return film(x, 'ascii-crt', { stueck: ['nacht', 'konsole', 'druck'], titelbild: 6.4, szenen: [['haken', g.hook, 2.4], ['lage', g.lage, 2.4], ['eins', x.i.sagt[0], 3.4], ['zwei', x.i.sagt[1], 3], ['ende', PROFIL, 3.6]], cfg: { hook: g.hook, lage: g.lage, szene: g.szene, eigen: g.eigen } });
};

// Gegner und Geräusch im Manga: [Gegner, Wort im Bild, Klang]
const MANGA = { 56: ['tropf', 'FSSSCH!', 'dampf'], 93: ['tropf', 'WUSCH!', 'platsch'], 100: ['tropf', 'WISCH!', 'wisch'], 101: ['fleck', 'SCHLÜRF!', 'surren'], 110: ['karton', 'RRRRT!', 'surren'] };
const KAMPF = [['fleck', 'WUMMS!', 'bumm'], ['tropf', 'ZACK!', 'schnapp'], ['karton', 'KRACH!', 'bumm'], ['fleck', 'BÄM!', 'bumm']];
const manga = erzaehlt('manga-panels', ['druck', 'konsole', 'house'], 5.6, { haken: 2.8, lage: 2.4, eins: 3, zwei: 3.9 }, (g, x) => {
  const [gegner, wort, klang] = MANGA[x.p.id] || x.wahl('gegner', KAMPF);
  return { vorher: x.i.geschichte[0], gegner, passend: !!MANGA[x.p.id], geraeusch: [wort, klang] };
});

const paketweg = (x) => {
  const g = geschichte(x, 'iso-infographic');
  return film(x, 'iso-infographic', { stueck: ['pop', 'lofi', 'neugier', 'house'], titelbild: 1, szenen: [['haken', g.hook, 2.6], ['lage', 'Aus dem Lager in Deutschland direkt vor deine Tür.', 4], ['eins', x.i.sagt[0], 3.6], ['zwei', x.i.sagt[1], 3], ['ende', PROFIL, 3.6]], cfg: { lieferzeit: x.p.shippingTime.replace('-', '–') } });
};
const wimmelhaus = (x) => {
  const g = geschichte(x, 'isometric-picture-book'), { hook } = g, lage = x.stimme ? g.lage : null;   // wird nur gesprochen
  return film(x, 'isometric-picture-book', { stueck: ['lofi', 'neugier', 'pop'], titelbild: .9, hook, szenen: [['haken', hook, 2.2], ['lage', lage, 4.4], ['eins', x.i.sagt[0], 3.8], ['zwei', x.i.sagt[1], 3], ['ende', PROFIL, 3.6]], cfg: { hook } });
};
const weltall = (x) => {
  const { hook } = geschichte(x, 'flat-space-explainer');
  return film(x, 'flat-space-explainer', { stueck: ['neugier', 'lofi', 'nacht', 'pop'], titelbild: 1, hook, szenen: [['haken', hook, 2.4], ['lage', 'Einmal aus dem Weltall, ohne einen einzigen Schnitt, bis zu dir nach Hause.', 6.2], ['eins', x.i.sagt[0], 3.6], ['zwei', x.i.sagt[1], 3], ['ende', PROFIL, 3.6]], cfg: { hook } });
};
/** Platine: Was Strom ins Handy bringt, lädt ein leeres Handy, alles andere ist das Bauteil, das der Leuchttafel fehlt. */
const LADEN = [61, 62, 65, 68, 69, 96, 97];
const platine = (x) => {
  const handy = LADEN.includes(x.p.id) && x.wahl('ziel', ['handy', 'tafel']) === 'handy', g = handy ? { hook: x.hook, lage: x.text('lage', x.i.geschichte[1]) } : geschichte(x, 'circuit-board');
  return film(x, 'circuit-board', { stueck: ['druck', 'nacht', 'house', 'konsole'], titelbild: .6, hook: g.hook, szenen: erzaehlung(x, g, { haken: 2.2, lage: 2.2, eins: 3, zwei: 3.4 }), cfg: { hook: g.hook, lage: g.lage, ziel: handy ? 'handy' : 'tafel' } });
};
/** Akte: Kommissar Katze löst den Fall. Der Flugscheiben-Werfer beginnt mit seiner eigenen, da ist die Katze die Täterin. */
const FUNDORT = { bad: 'im Bad', sport: 'Sporttasche', auto: 'im Auto', garage: 'Garage', schreibtisch: 'Schreibtisch', wohnen: 'Wohnzimmer', kueche: 'Küche', schlafen: 'Nachttisch', garten: 'Garten', unterwegs: 'unterwegs' };
const katzenakte = (x) => {
  const { p, i } = x, g = x.wahl('geschichte', [...(p.id === 112 ? [null] : []), ...geschichten('halftone-dossier', i, p.id)]), haken = g ? x.text('haken', g[0]) : x.hook;
  const zeilen = g ? [0, 1, 2].map((n) => i.akte[n]) : ['Tasse geschubst', 'Sofa zerkratzt', 'Motiv: Langeweile'], urteil = g ? x.text('da', x.wahl('urteil', ['Fall gelöst:|$P.', '$P war es.|Eindeutig.', 'Gefunden:|$N.']).replace(/\$[PN]/g, (q) => setzeEin(q, i))) : 'Urteil: mehr Spielzeit';
  return film(x, 'halftone-dossier', {
    stueck: ['pop', 'neugier', 'nacht', 'lofi'], titelbild: 1.4, hook: haken,
    szenen: [['haken', haken, 3.2], ['lage', g ? zeilen.join(' ') : 'Akte Katze. Tasse geschubst, Sofa zerkratzt. Motiv: Langeweile.', 4.6], ['urteil', g ? 'Fall gelöst.' : 'Urteil: mehr Spielzeit.', 1.8], ['eins', i.sagt[0], g ? 3.6 : 5], ['zwei', i.sagt[1], 3], ['ende', PROFIL, 3.6]],
    cfg: { hook: haken, zeilen, urteil, ...(g ? { fall: 'kommissar', akte: `Akte ${i.wort}`, nr: `Fall ${p.id}`, angaben: [['Fundort:', FUNDORT[i.ort]], ['Alibi:', 'keins']], stempel: 'FALL GELÖST' } : { fall: 'tasse', akte: 'AKTE KATZE', nr: 'Nr. 1', angaben: [['Beruf:', 'Katze'], ['Reue:', 'keine']], stempel: 'MEHR SPIELZEIT' }) }
  });
};
const waermebild = (x) => {
  const g = geschichte(x, 'thermal-camera'), [satz, rest] = x.i.sagt[0].split(/(?<=\.) /);
  return film(x, 'thermal-camera', { stueck: ['neugier', 'nacht', 'house'], titelbild: 2.2, hook: g.hook, szenen: [['haken', g.hook, 2.6], ['lage', g.lage, 3], ['eins', satz, 1.8], ['foto', rest || null, 1.6], ['zwei', x.i.sagt[1], 3], ['ende', PROFIL, 3.6]], cfg: { hook: g.hook, lage: g.lage, da: g.da, szene: g.szene, eigen: g.eigen, kulisse: x.wahl('kulisse', ['zimmer', 'kueche']), tier: x.wahl('tier', ['katze', 'hund', 'katze']) } });
};
/** Kreidetafel: Haken, zwei Sätze an der Tafel, dann das Produkt. Zum zweiten Satz steht eine Rechnung oder ein Ablauf an der Tafel. */
const TAFELSATZ = { rechnung: ['Wir rechnen|zusammen:', 'Kopfrechnen.|Ganz einfach:', 'Und jetzt|die Rechnung.'], schritte: ['So geht das:', 'In drei Schritten:', 'Zum Mitschreiben:'] };
const tafelstunde = (x) => {
  const g = geschichte(x, 'chalkboard'), bild = g.da && !g.eigen ? 'schritte' : x.wahl('tafelbild', ['rechnung', 'schritte']), da = g.da || x.text('da', x.wahl('tafelsatz', TAFELSATZ[bild]));
  return film(x, 'chalkboard', { stueck: ['lofi', 'neugier', 'pop'], titelbild: 1.6, hook: g.hook, szenen: [['haken', g.hook, 3], ['eins', g.lage, 3.4], ['zwei', da, 3.8], ['da', x.i.sagt[1], 3.4], ['ende', PROFIL, 3.6]], cfg: { hook: g.hook, tafel: [g.lage, da], bild, eigen: g.eigen ? x.p.id : 0 } });
};
const kratzfilm = (x) => {
  const g = geschichte(x, 'scratch-film');
  return film(x, 'scratch-film', { stueck: ['nacht', 'neugier', 'stummfilm'], titelbild: 5, szenen: [['haken', g.hook, 2.6], ['lage', g.lage, 2.6], ['eins', 'Licht an.', 1.6], ['zeig', x.i.sagt[0], 3], ['zwei', x.i.sagt[1], 3], ['ende', PROFIL, 3.6]], cfg: { hook: g.hook, lage: g.lage, szene: g.szene, eigen: g.eigen } });
};
/** Stummfilm: Jagd auf das letzte Prozent Akku oder auf das Produkt, das davonläuft. */
const stummfilm = (x) => {
  const g = geschichte(x, 'silent-film');
  return film(x, 'silent-film', { stueck: ['stummfilm', 'neugier', 'mittelalter'], titelbild: .6, hook: g.hook, szenen: [['haken', g.hook, 2.7], ['lage', g.lage, 3.1], ['eins', x.i.sagt[0], 3.6], ['zwei', x.i.sagt[1], 3], ['ende', PROFIL, 3.6]], cfg: { hook: g.hook, ruf: g.lage, da: g.da, prozent: g.eigen } });
};

/** Schilderwelt: Diese vier haben eine Panne am Straßenrand mit eigenen Bildern, alle anderen eine Schildergeschichte. */
const PANNE = { 63: 'Reifen platt.|Und jetzt?', 78: 'Panne.|Im Dunkeln.', 105: 'Eis auf|der Scheibe.', 113: 'Panne.|Im Dunkeln.' };
/** „#zahn“ ist eine eigene Zeichnung, „#!“ schreibt Text, alles andere kommt aus Bootstrap Icons. */
const bild = (n) => umrisse(/^#[a-z]{2}/.test(n) ? n.slice(1) : n.startsWith('#') ? n : `bi-${n}`);
const schilder = (x) => {
  const { p, i } = x, panne = PANNE[p.id], fakten = i.fakten.slice(0, 3);
  const g = x.wahl('geschichte', [null, ...geschichten('pictogram-motion', i, p.id)]), [hook, lage, versuch, bilder] = g || [panne || i.fest.hooks[0], i.fest.akte[1], i.fest.akte[2], WENN[p.id].zeichen.slice(1, 4).join(' ')];
  const h = x.text('haken', hook), l = x.text('lage', lage), v = x.text('versuch', versuch), eigen = !g && panne;
  return film(x, 'pictogram-motion', {
    stueck: ['house', 'pop', 'neugier', 'druck'], titelbild: .6, hook: h, szenen: [['haken', h, 2.2], ['lage', l, 1.9], ['falsch', v, 2], ['eins', i.sagt[0], 3.2], ['zwei', i.sagt[1], 3], ['ende', PROFIL, 3.6]],
    cfg: { hook: h, lage: l, versuch: v, fakten, panne: eigen ? p.id : 0, wetter: eigen ? { 63: 'regen', 105: 'schnee' }[p.id] || 'punkte' : x.wahl('wetter', ['punkte', 'regen']), zeichen: { aus: bild('lightbulb-off'), tank: bild('fuel-pump'), bilder: bilder.split(' ').map(bild), fakten: fakten.map((f) => bild(fuerAngabe(f))) } }
  });
};

/** Zeichentrick von 1930: Eine Tasse jagt etwas über die Arbeitsplatte, bis das Produkt in Farbe dazwischenplumpst. Bei fünf Produkten geht es danach gemeinsam weiter. */
const JAGD = { 76: ['kartoffel', 'rein'], 77: ['mehltuete', 'drauf'], 85: ['tomate', 'spritz'], 86: ['kapsel', 'rein'], 92: ['teebeutel', 'tasse'] };
const BEUTE = { zucker: ['der', 'Zuckerwürfel'], wecker: ['der', 'Wecker'], keks: ['der', 'Keks'], kartoffel: ['die', 'Kartoffel'], socke: ['die', 'Socke'], teebeutel: ['der', 'Teebeutel'], tomate: ['die', 'Tomate'], mehltuete: ['die', 'Mehltüte'] };
const trickfilm = (x) => {
  const eigen = JAGD[x.p.id] || [], ding = kulisse(x, Object.keys(BEUTE), eigen[0]), [der, wort] = ding === 'kapsel' ? ['die', 'Kapsel'] : BEUTE[ding];
  const [ruf, lauf] = x.wahl('geschichte', [['Die Tasse jagt|$B.', '$E ist leider|schneller.'], ['Haltet|$A!', 'Die Tasse kommt|nicht hinterher.'], ['Warum rennt|$N?', 'Frag mal|die Tasse.'], ['Stehen bleiben,|$W!', '$E denkt|nicht dran.']]).map((s) => setzeEin(s, { der, wort }));
  const hook = x.text('haken', ruf), lage = x.text('lage', lauf), da = x.text('da', setzeEin(x.wahl('auftritt', ['Halt!|$P.', 'Moment mal.|$P!', 'Rumms.|$P.']), x.i));
  return film(x, 'rubber-hose', { stueck: ['stummfilm', 'pop', 'neugier'], titelbild: 1.4, hook, szenen: [['haken', hook, 2.8], ['lage', lage, 2.3], ['eins', x.i.sagt[0], 3.8], ['zwei', x.i.sagt[1], 3.4], ['ende', PROFIL, 3.6]], cfg: { ding, art: ding === eigen[0] ? eigen[1] : 'tanz', hook, lage, da } });
};

module.exports = {
  'one-line': linie, 'bauhaus-shapes': formen, 'pop-art': popart, 'ascii-crt': bildschirm, 'manga-panels': manga, 'iso-infographic': paketweg, 'isometric-picture-book': wimmelhaus, 'flat-space-explainer': weltall,
  'halftone-dossier': katzenakte, 'thermal-camera': waermebild, chalkboard: tafelstunde, 'circuit-board': platine, 'scratch-film': kratzfilm, 'silent-film': stummfilm, 'pictogram-motion': schilder, 'rubber-hose': trickfilm,
  blueprint: erzaehlt('blueprint', ['neugier', 'lofi', 'nacht', 'house'], 5.2, { haken: 2.8, fakten: 0, eins: 3.2, zwei: 3.4 }),
  engraving: erzaehlt('engraving', ['edel', 'mittelalter', 'neugier'], 5.6, { haken: 2.8, fakten: 2, eins: 3.6, zwei: 3 }),
  'swiss-motion': erzaehlt('swiss-motion', ['house', 'pop', 'druck'], 1, { haken: 2.4, fakten: 0, eins: 3.4, zwei: 4.8, ende: 3.6 }),
  'hologram-hud': erzaehlt('hologram-hud', ['nacht', 'druck', 'house'], 4, { haken: 2.8, fakten: 0, eins: 3.4, zwei: 3.6 }),
  'firefly-pointillism': erzaehlt('firefly-pointillism', ['ruhig', 'lofi', 'edel', 'nacht'], 5.4, { haken: 3.4, eins: 4, zwei: 3 }),
  'art-deco': erzaehlt('art-deco', ['edel', 'stummfilm', 'neugier'], 5, { haken: 3, eins: 3.6, zwei: 3.6 }),
  risograph: erzaehlt('risograph', ['pop', 'lofi', 'house', 'neugier'], .8, { haken: 2.8, lage: 2.6, eins: 3, zwei: 3.2 }, (g, x) => ({ szene: g.szene || kulisse(x, ['stadt', 'meer']) })),
  'midcentury-toon': erzaehlt('midcentury-toon', ['neugier', 'lofi', 'stummfilm', 'pop'], .9, { haken: 2.8, lage: 2.4, eins: 5.6, zwei: 3 }),
  'spy-titles': erzaehlt('spy-titles', ['nacht', 'neugier', 'druck'], .8, { haken: 3, lage: 2.4, eins: 3.4, zwei: 4.2 }),
  'silhouette-rhythm': erzaehlt('silhouette-rhythm', ['house', 'pop', 'druck', 'nacht'], .8, { haken: 2.8, lage: 2, eins: 3.6, zwei: 3.4 }, (g, x) => ({ gruppe: kulisse(x, ['tanz', 'weg', 'jubel', 'lauf'], { 58: 'lauf', 106: 'band', 114: 'tanz' }[x.p.id]) })),
  'stick-explainer': erzaehlt('stick-explainer', ['lofi', 'neugier', 'pop', 'stummfilm'], 1, { haken: 3, lage: 2.6, eins: 4, zwei: 3.4 }, (g, x) => ({ szene: g.szene || kulisse(x, ['suche', 'wolke', 'berg', 'rad'], { 62: 'handy', 105: 'eis', 116: 'schrank' }[x.p.id]) })),
  woodcut: erzaehlt('woodcut', ['mittelalter', 'neugier', 'edel'], .6, { haken: 2.4, lage: 2.2, da: true, eins: 3.6, zwei: 3 }, (g, x) => ({ szene: g.szene || kulisse(x, ['haus', 'berg', 'welle'], { 107: 'fernseher', 108: 'haus' }[x.p.id]) })),
  // Papier und Licht: ein Zug fährt durch die Papiernacht, ein Fenster ist noch dunkel
  'paper-lantern': erzaehlt('paper-lantern', ['ruhig', 'edel', 'lofi'], .4, { haken: 2.7, lage: 2.6, da: true, eins: 3.6, zwei: 2.8 }),
  // Kinderbuch: das Monster unterm Bett bekommt etwas
  'crayon-book': erzaehlt('crayon-book', ['neugier', 'lofi', 'ruhig'], 1.2, { haken: 2.6, lage: 2.8, da: true, eins: 3.6, zwei: 3 }),
  // Buntglas: Die Sonne geht unter, dann leuchtet das Fenster
  'stained-glass': erzaehlt('stained-glass', ['edel', 'ruhig', 'mittelalter'], .8, { haken: 3, lage: 2.3, eins: 3.9, zwei: 3 }),
  // Mittelalter-Buch: Der Ritter sucht, die Schnecke am Rand weiß es längst
  'gilded-illumination': erzaehlt('gilded-illumination', ['mittelalter', 'edel', 'neugier'], 1, { haken: 2.8, lage: 2.5, da: true, eins: 3.8, zwei: 3.6 }, (g) => ({ schluessel: g.eigen })),
  // Skizze wird bunt: ohne Farbe gezeichnet, dann läuft das Aquarell hinein
  'urban-sketch': erzaehlt('urban-sketch', ['ruhig', 'lofi', 'neugier'], 1.6, { haken: 2.9, lage: 2.3, da: true, eins: 4.4, zwei: 3.2 }, (g, x) => {
    const daheim = { 56: 'bad', 91: 'bad', 93: 'hof', 100: 'zimmer', 101: 'zimmer' }[x.p.id], ort = g.szene || kulisse(x, ['gasse', 'zimmer', 'hof', 'bad'], daheim);
    return { ort, arbeit: ort === daheim };
  }),
  // 80er-Anime: Nachtfahrt durch die Neonstadt
  'cel-anime-80s': erzaehlt('cel-anime-80s', ['nacht', 'house', 'druck'], 1.2, { haken: 2.8, lage: 2.2, da: true, eins: 4, zwei: 3.2 }, (g, x) => ({ kulisse: x.wahl('kulisse', ['fahrt', 'dach', 'heck']) })),
  // Papiercollage: aus der Zeitung geschnitten und zwischen gerissenes Papier geklebt
  'vintage-collage': erzaehlt('vintage-collage', ['neugier', 'lofi', 'stummfilm', 'mittelalter'], 1.6, { haken: 3, lage: 2.6, da: true, eins: 3.8, zwei: 3.2 }),
  // Aquarell: Der Abend läuft ins nasse Papier
  watercolor: erzaehlt('watercolor', ['ruhig', 'edel', 'lofi'], 1.8, { haken: 3, lage: 2.6, da: true, eins: 4, zwei: 3.2 }),
  // Ölgemälde: mit dem Spachtel gemalt, am Ende im Goldrahmen
  impasto: erzaehlt('impasto', ['edel', 'ruhig', 'neugier'], 5.6, { haken: 3, lage: 2.9, da: true, eins: 3.8, zwei: 3.2 })
};
