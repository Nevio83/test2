// Stile, die das Produkt aus seinem Foto neu zeichnen: Linie, Bauplan, Kupferstich und so weiter.

const { PROFIL, freisteller, farbenVon } = require('../hilfen.js');
const { ARTIKEL, film, erzaehlung } = require('./geruest.js');
const { umrisse } = require('../zeichen.js');

/** Eine Linie: erst raten lassen, dann auflösen. */
async function linie(x) {
  const { p, i, z, alle, inhalte } = x, andere = z.mische([...alle.values()].filter((q) => q.id !== p.id && q.inStock !== false && inhalte[q.id] && inhalte[q.id].wort !== i.wort).map((q) => inhalte[q.id].wort)).slice(0, 2);
  const antworten = z.mische([i.wort, ...andere]);
  return film(x, 'one-line', {
    stueck: 'ruhig', hook: 'Eine Linie. Erkennst du es?', titelbild: 5,
    szenen: [['haken', 'Eine Linie. Erkennst du es?', 2.6], ['raten', antworten.map((a) => `${a}?`).join(' '), 3], ['eins', `${ARTIKEL[i.der]} ${i.wort}. ${i.sagt[0]}`, 3], ['zwei', i.sagt[1], 3], ['ende', PROFIL, 3.6]],
    cfg: { frage: 'Eine Linie.|Erkennst du es?', antworten }
  });
}

const bauplan = (x) => film(x, 'blueprint', { stueck: 'neugier', titelbild: 5.2, szenen: erzaehlung(x, { haken: 2.8, eins: 3.2, zwei: 3.4 }) });
const kupferstich = (x) => film(x, 'engraving', { stueck: 'edel', titelbild: 5.6, szenen: erzaehlung(x, { haken: 2.8, eins: 3.6, zwei: 3 }) });
const schweiz = (x) => film(x, 'swiss-motion', { stueck: 'house', titelbild: 1, szenen: erzaehlung(x, { haken: 2.4, eins: 3.4, zwei: 4.8, ende: 3.6 }) });

/** Grundformen: Der Haken ist die Frage, was aus Kreis, Dreieck und Rechteck wird. */
const formen = (x) => film(x, 'bauhaus-shapes', {
  stueck: 'neugier', hook: 'Kreis. Dreieck. Rechteck. Und zusammen?', titelbild: 5,
  szenen: [['haken', 'Kreis. Dreieck. Rechteck.', 2.2], ['bau', 'Und zusammen?', 2], ['eins', `${ARTIKEL[x.i.der]} ${x.i.wort}. ${x.i.sagt[0]}`, 3.2], ['zwei', x.i.sagt[1], 2.6], ['ende', PROFIL, 3.6]]
});
const popart = (x) => { const f = farbenVon(x.p).filter((c) => c.nr).map((c) => freisteller(x.p.id, c.nr)); return film(x, 'pop-art', { stueck: 'pop', titelbild: .6, szenen: erzaehlung(x, { haken: 2.6, eins: 3, zwei: 3.6 }), cfg: { fotos: [freisteller(x.p.id), ...f] } }); };
const hologramm = (x) => film(x, 'hologram-hud', { stueck: 'nacht', titelbild: 4, szenen: erzaehlung(x, { haken: 2.8, eins: 3.4, zwei: 3.6 }) });
const bildschirm = (x) => film(x, 'ascii-crt', { stueck: 'nacht', titelbild: 6.4, szenen: [['haken', x.hook, 2.4], ['lage', x.i.akte[1], 2.4], ['eins', x.i.sagt[0], 3.4], ['zwei', x.i.sagt[1], 3], ['ende', PROFIL, 3.6]] });
const gluehwuermchen = (x) => film(x, 'firefly-pointillism', { stueck: 'ruhig', titelbild: 5.4, szenen: erzaehlung(x, { haken: 3.4, eins: 4, zwei: 3 }) });
const artdeco = (x) => film(x, 'art-deco', { stueck: 'edel', titelbild: 5, szenen: erzaehlung(x, { haken: 3, eins: 3.6, zwei: 3.6 }) });
const riso = (x) => film(x, 'risograph', { stueck: 'pop', titelbild: .8, szenen: erzaehlung(x, { haken: 2.8, lage: 2.6, eins: 3, zwei: 3.2 }) });
// Gegner und Geräusch: [Wort im Bild, Klang]
const MANGA = { 56: ['tropf', 'FSSSCH!', 'dampf'], 93: ['tropf', 'WUSCH!', 'platsch'], 100: ['tropf', 'WISCH!', 'wisch'], 101: ['fleck', 'SCHLÜRF!', 'surren'], 110: ['karton', 'RRRRT!', 'surren'] };
const manga = (x) => { const [gegner, wort, klang] = MANGA[x.p.id]; return film(x, 'manga-panels', { stueck: 'druck', titelbild: 5.6, szenen: erzaehlung(x, { haken: 2.8, lage: 2.4, eins: 3, zwei: 3.9 }), cfg: { gegner, geraeusch: [wort, klang] } }); };
const lehrfilm = (x) => film(x, 'midcentury-toon', { stueck: 'neugier', titelbild: .9, szenen: erzaehlung(x, { haken: 2.8, lage: 2.4, eins: 5.6, zwei: 3 }) });
const agentenfilm = (x) => film(x, 'spy-titles', { stueck: 'nacht', titelbild: .8, szenen: erzaehlung(x, { haken: 3, lage: 2.4, eins: 3.4, zwei: 4.2 }) });
const schattenrisse = (x) => film(x, 'silhouette-rhythm', { stueck: 'house', titelbild: .8, szenen: erzaehlung(x, { haken: 2.8, lage: 2, eins: 3.6, zwei: 3.4 }) });
const paketweg = (x) => film(x, 'iso-infographic', { stueck: 'pop', titelbild: 1, szenen: [['haken', x.hook, 2.6], ['lage', 'Aus dem Lager in Deutschland direkt vor deine Tür.', 4], ['eins', x.i.sagt[0], 3.6], ['zwei', x.i.sagt[1], 3], ['ende', PROFIL, 3.6]], cfg: { lieferzeit: x.p.shippingTime.replace('-', '–') } });
const DEN = { der: 'den', die: 'die', das: 'das' };
const wimmelhaus = (x) => {
  const hook = `Findest du ${DEN[x.i.der]} ${x.i.wort}?`;
  return film(x, 'isometric-picture-book', { stueck: 'lofi', titelbild: .9, hook, szenen: [['haken', hook, 2.2], ['lage', 'Schau genau hin. Drei, zwei, eins.', 4.4], ['eins', x.i.sagt[0], 3.8], ['zwei', x.i.sagt[1], 3], ['ende', PROFIL, 3.6]], cfg: { hook } });
};
const strichmaennchen = (x) => film(x, 'stick-explainer', { stueck: 'lofi', titelbild: 1, szenen: erzaehlung(x, { haken: 3, lage: 2.6, eins: 4, zwei: 3.4 }) });
const LANDUNG = ['Irgendwo da unten|fehlt noch was.', 'Bitte anschnallen.|Wir landen.', 'Von ganz oben|bis zu dir.'];
const weltall = (x) => {
  const hook = LANDUNG[(x.saat + x.p.id) % LANDUNG.length];
  return film(x, 'flat-space-explainer', { stueck: 'neugier', titelbild: 1, hook, szenen: [['haken', hook, 2.4], ['lage', 'Einmal aus dem Weltall, ohne einen einzigen Schnitt, bis zu dir nach Hause.', 6.2], ['eins', x.i.sagt[0], 3.6], ['zwei', x.i.sagt[1], 3], ['ende', PROFIL, 3.6]], cfg: { hook } });
};
const katzenakte = (x) => film(x, 'halftone-dossier', { stueck: 'pop', titelbild: 1.2, szenen: [
  ['haken', x.hook, 3.2], ['lage', 'Akte Katze. Tasse geschubst, Sofa zerkratzt. Motiv: Langeweile.', 4.6], ['urteil', 'Urteil: mehr Spielzeit.', 1.8], ['eins', x.i.sagt[0], 5], ['zwei', x.i.sagt[1], 3], ['ende', PROFIL, 3.6]
] });
const platine = (x) => film(x, 'circuit-board', { stueck: 'druck', titelbild: .6, szenen: erzaehlung(x, { haken: 2.2, lage: 2.2, eins: 3, zwei: 3.4 }) });
const waermebild = (x) => film(x, 'thermal-camera', { stueck: 'neugier', titelbild: 2.2, hook: 'Was ist da so heiß?', szenen: [
  ['haken', 'Was ist da so heiß?', 2.6], ['lage', 'Die Wohnung ist kalt. Nur eine Stelle leuchtet.', 3], ['eins', x.i.sagt[0].split(/(?<=\.) /)[0], 1.8], ['foto', x.i.sagt[0].split(/(?<=\.) /)[1] || null, 1.6], ['zwei', x.i.sagt[1], 3], ['ende', PROFIL, 3.6]
], cfg: { hook: 'Was ist da|so heiß?' } });
// Kreidetafel: Haken, zwei Sätze an der Tafel, dann das Produkt
const STUNDE = {
  91: ['Wie macht Schall|eine Brille sauber?', 'Ultraschall läuft durch das Wasser.', 'Winzige Bläschen entstehen und platzen. Dabei löst sich der Schmutz.', 'Achtzehn Zeitstufen, und die Heizfunktion hilft mit.'],
  77: ['Wie viel wiegt|nur das Mehl?', 'Leere Schüssel auf die Waage, dann Tara drücken.', 'Die Anzeige steht auf null. Jetzt zählt nur noch das Mehl.', 'Sie wiegt bis zehn Kilo, aufs Gramm genau.'],
  84: ['Wo kommt keine|Bürste hin?', 'Zwischen den Zähnen ist es eng. Die Borsten sind zu dick.', 'Ein Wasserstrahl passt durch und spült den Rest heraus.', 'Vier Modi, kabellos und leise.']
};
const tafelstunde = (x) => { const [hook, eins, zwei, da] = STUNDE[x.p.id]; return film(x, 'chalkboard', { stueck: 'lofi', titelbild: 1.6, hook: hook.replace('|', ' '), szenen: [['haken', hook, 3], ['eins', eins, 3.4], ['zwei', zwei, 3.8], ['da', da, 3.4], ['ende', PROFIL, 3.6]], cfg: { hook, tafel: [eins, zwei] } }); };
const kratzfilm = (x) => film(x, 'scratch-film', { stueck: 'nacht', titelbild: 5, szenen: [['haken', x.hook, 2.6], ['lage', x.i.akte[1], 2.6], ['eins', 'Licht an.', 1.6], ['zeig', x.i.sagt[0], 3], ['zwei', x.i.sagt[1], 3], ['ende', PROFIL, 3.6]] });
const holzschnitt = (x) => film(x, 'woodcut', { stueck: 'mittelalter', titelbild: .6, szenen: erzaehlung(x, { haken: 2.4, lage: 2, eins: 3.6, zwei: 3 }) });

/** Papier und Licht: ein Zug fährt durch die Papiernacht, ein Fenster ist noch dunkel. [Haken, Lage, Satz im Fenster] */
const NACHTZUG = {
  83: ['Alle Fenster hell.|Nur deins nicht.', 'Hier fehlt|eine kleine Lampe.', 'Schirm ab,|Wellen an.'],
  87: ['Im Dorf ist Licht.|Nur bei dir nicht.', 'Da steht nur|eine leere Flasche.', 'Aufstecken,|antippen.'],
  108: ['Nächster Halt:|dein Tisch.', 'Durch Schnee|und Nacht.', 'Diese Lok|baust du selbst.']
};
const papiernacht = (x) => { const [hook, lage, da] = NACHTZUG[x.p.id]; return film(x, 'paper-lantern', { stueck: 'ruhig', titelbild: .4, hook: hook.replace('|', ' '), szenen: [['haken', hook, 2.7], ['lage', lage, 2.6], ['eins', x.i.sagt[0], 3.6], ['zwei', x.i.sagt[1], 2.8], ['ende', PROFIL, 3.6]], cfg: { hook, lage, da } }); };

/** Kinderbuch: das Monster unterm Bett bekommt eine Lampe. */
const kinderbuch = (x) => film(x, 'crayon-book', { stueck: 'neugier', titelbild: 1.2, hook: 'Unterm Bett wohnt jemand.', szenen: [['haken', 'Unterm Bett|wohnt jemand.', 2.6], ['lage', 'Das Monster hat|Angst im Dunkeln.', 2.8], ['eins', x.i.sagt[0], 3.6], ['zwei', x.i.sagt[1], 3], ['ende', PROFIL, 3.6]], cfg: { hook: 'Unterm Bett|wohnt jemand.', lage: 'Das Monster hat|Angst im Dunkeln.', da: x.p.id === 113 ? 'Jetzt leuchtet|sein Kopf.' : 'Licht aus.|Wellen an.' } });

/** Stummfilm: Jagd auf das letzte Prozent. [Haken, Satz zum Produkt] */
const AKKU = { 65: ['Das letzte Prozent|haut ab!', 'Einfach|ablegen.'], 68: ['Das letzte Prozent|haut ab!', 'Sieben auf|einen Streich.'], 96: ['Das letzte Prozent|haut ab!', 'Drei Geräte.|Ein Akku.'], 97: ['Das letzte Prozent|haut ab!', 'Einfach|anstecken.'] };
const stummfilm = (x) => { const [hook, da] = AKKU[x.p.id]; return film(x, 'silent-film', { stueck: 'stummfilm', titelbild: .6, hook: hook.replace('|', ' '), szenen: [['haken', hook, 2.7], ['lage', 'Halt! Ich brauche dich!', 3.1], ['eins', x.i.sagt[0], 3.6], ['zwei', x.i.sagt[1], 3], ['ende', PROFIL, 3.6]], cfg: { hook, ruf: 'Halt! Ich|brauche dich!', da } }); };

/** Schilderwelt: Panne am Straßenrand. [Haken, drei Zeichen zu den Fakten] */
const PANNE = {
  63: ['Reifen platt.|Und jetzt?', ['speedometer2', 'arrow-up', 'usb-c']], 78: ['Panne.|Im Dunkeln.', ['layers', 'magnet', 'arrow-90deg-down']],
  105: ['Eis auf|der Scheibe.', ['magnet', 'arrow-left-right', 'car-front']], 113: ['Panne.|Im Dunkeln.', ['zoom-in', 'arrow-90deg-down', 'sliders']]
};
const schilder = (x) => { const [hook, f] = PANNE[x.p.id], u = (n) => umrisse(`bi-${n}`); return film(x, 'pictogram-motion', { stueck: 'house', titelbild: .6, hook: hook.replace('|', ' '), szenen: [['haken', hook, 2.2], ['lage', x.i.akte[1], 1.9], ['falsch', x.i.akte[2], 2], ['eins', x.i.sagt[0], 3.2], ['zwei', x.i.sagt[1], 3], ['ende', PROFIL, 3.6]], cfg: { hook, zeichen: { aus: u('lightbulb-off'), tank: u('fuel-pump'), fakten: f.map(u) } } }); };

/** Buntglas: Die Sonne geht unter, die Lampe übernimmt. */
const buntglas = (x) => film(x, 'stained-glass', { stueck: 'edel', titelbild: .8, hook: 'Die Sonne geht. Wer leuchtet jetzt?', szenen: [['haken', 'Die Sonne geht.|Wer leuchtet jetzt?', 3], ['lage', 'Erst wird es dunkel.', 2.3], ['eins', x.i.sagt[0], 3.9], ['zwei', x.i.sagt[1], 3], ['ende', PROFIL, 3.6]], cfg: { hook: 'Die Sonne geht.|Wer leuchtet jetzt?', lage: 'Erst wird es|dunkel.' } });

/** Mittelalter-Buch: Der Ritter sucht seinen Schlüssel, die Schnecke am Rand trägt ihn die ganze Zeit. */
const handschrift = (x) => film(x, 'gilded-illumination', { stueck: 'mittelalter', titelbild: 1, hook: 'Der Ritter sucht seinen Schlüssel.', szenen: [['haken', 'Der Ritter sucht|seinen Schlüssel.', 2.8], ['lage', 'Dabei ist es stockdunkel.', 2.5], ['eins', x.i.sagt[0], 3.8], ['zwei', x.i.sagt[1], 3.6], ['ende', PROFIL, 3.6]], cfg: { hook: 'Der Ritter sucht|seinen Schlüssel.', lage: 'Dabei ist es|stockdunkel.', da: 'Dann geht|das Licht an.' } });

/** Skizze wird bunt: Ohne Farbe gezeichnet, wo geputzt wird, läuft das Aquarell zurück. */
const ORTSNAME = { 56: 'Bad', 91: 'Bad', 93: 'Haus', 100: 'Zimmer', 101: 'Zimmer' };
const skizze = (x) => { const o = ORTSNAME[x.p.id], hook = x.p.id === 101 ? 'Nur der Fleck|hat hier Farbe.' : `Dieses ${o} hat|keine Farbe mehr.`; return film(x, 'urban-sketch', { stueck: 'ruhig', titelbild: 1.6, hook: hook.replace('|', ' '), szenen: [['haken', hook, 2.9], ['lage', x.i.akte[1], 2.3], ['eins', x.i.sagt[0], 4.4], ['zwei', x.i.sagt[1], 3.2], ['ende', PROFIL, 3.6]], cfg: { hook, lage: x.i.akte[1], da: 'Wo er putzt,|kommt Farbe rein.' } }); };

/** 80er-Anime: Nachtfahrt durch die Neonstadt, im Auto greift oder koppelt es von selbst. */
const nachtfahrt = (x) => { const h = x.p.id === 61 ? 'Einsteigen.|Mehr nicht.' : 'Er greift|von selbst zu.'; return film(x, 'cel-anime-80s', { stueck: 'nacht', titelbild: 1.2, hook: h.replace('|', ' '), szenen: [['haken', h, 2.8], ['lage', x.i.akte[1], 2.2], ['eins', x.i.sagt[0], 4], ['zwei', x.i.sagt[1], 3.2], ['ende', PROFIL, 3.6]], cfg: { hook: h, lage: x.i.akte[1], da: x.p.id === 61 ? 'Verbunden.|Ohne Kabel.' : 'Zack.|Sitzt und lädt.' } }); };

/** Zeichentrick von 1930: Eine Tasse jagt eine Zutat, bis das Produkt in Farbe auf der Arbeitsplatte landet. */
const JAGD = { 76: ['kartoffel', 'eine Kartoffel.', 'Sie'], 77: ['mehltuete', 'eine Mehltüte.', 'Sie'], 85: ['tomate', 'eine Tomate.', 'Sie'], 86: ['kapsel', 'eine Kapsel.', 'Sie'], 92: ['teebeutel', 'einen Teebeutel.', 'Er'] };
const trickfilm = (x) => { const [ding, wen, wer] = JAGD[x.p.id], hook = `Die Tasse jagt|${wen}`; return film(x, 'rubber-hose', { stueck: 'stummfilm', titelbild: 1.4, hook: hook.replace('|', ' '), szenen: [['haken', hook, 2.8], ['lage', `${wer} ist leider|schneller.`, 2.3], ['eins', x.i.sagt[0], 3.8], ['zwei', x.i.sagt[1], 3.4], ['ende', PROFIL, 3.6]], cfg: { ding, hook, lage: `${wer} ist leider|schneller.`, da: `Halt! ${x.i.der === 'die' ? 'Die' : x.i.der === 'das' ? 'Das' : 'Der'}|${x.i.wort}.` } }); };

/** Papiercollage: aus der Zeitung geschnitten und zwischen gerissenes Papier geklebt. */
const GEKLEBT = { 92: ['Grüner Tee|mag kein Kochen.', 'Kochen? Raten?|Beides nicht.', 'Einfach aufs|Thermometer sehen.'], 107: ['Diese Uhr|baust du selbst.', 'Geklebt ist|nur dieses Bild.', 'Die Uhr wird|gesteckt.'], 108: ['Diese Lok kommt|in Einzelteilen.', 'Geklebt ist|nur dieses Bild.', 'Die Lok wird|gesteckt.'] };
const collage = (x) => { const [hook, lage, da] = GEKLEBT[x.p.id]; return film(x, 'vintage-collage', { stueck: 'neugier', titelbild: 1.6, hook: hook.replace('|', ' '), szenen: [['haken', hook, 3], ['lage', lage, 2.6], ['eins', x.i.sagt[0], 3.8], ['zwei', x.i.sagt[1], 3.2], ['ende', PROFIL, 3.6]], cfg: { hook, lage, da } }); };

/** Aquarell: Der Abend läuft ins nasse Papier, dann geht das Licht an. */
const aquarell = (x) => film(x, 'watercolor', { stueck: 'ruhig', titelbild: 1.8, hook: 'Ein Abend aus Wasser und Farbe.', szenen: [['haken', 'Ein Abend aus|Wasser und Farbe.', 3], ['lage', 'Nur das Licht|fehlt noch.', 2.6], ['eins', x.i.sagt[0], 4], ['zwei', x.i.sagt[1], 3.2], ['ende', PROFIL, 3.6]], cfg: { hook: 'Ein Abend aus|Wasser und Farbe.', lage: 'Nur das Licht|fehlt noch.', da: `${x.i.der === 'die' ? 'Die' : 'Der'} ${x.i.wort}.` } });

/** Ölgemälde: mit dem Spachtel gemalt, am Ende im Goldrahmen. */
const GEMALT = { 83: ['Dieses Bild|kann leuchten.', 'Erst kommt|die Nacht.', 'Dann kommt|das Licht.'], 85: ['Das wird ein|Ölgemälde.', 'Mit Öl kennt|sie sich aus.', 'Gemalt? Nein.|Echt.'], 92: ['Das wird ein|Stillleben.', 'Erst die Tassen,|dann das Wasser.', 'Gemalt? Nein.|Echt.'] };
const oelbild = (x) => { const [hook, lage, da] = GEMALT[x.p.id]; return film(x, 'impasto', { stueck: 'edel', titelbild: 5.6, hook: hook.replace('|', ' '), szenen: [['haken', hook, 3], ['lage', lage, 2.9], ['eins', x.i.sagt[0], 3.8], ['zwei', x.i.sagt[1], 3.2], ['ende', PROFIL, 3.6]], cfg: { hook, lage, da } }); };

module.exports = { impasto: oelbild, watercolor: aquarell, 'vintage-collage': collage, 'rubber-hose': trickfilm, 'cel-anime-80s': nachtfahrt, 'urban-sketch': skizze, 'gilded-illumination': handschrift, 'stained-glass': buntglas, 'pictogram-motion': schilder, 'silent-film': stummfilm, 'crayon-book': kinderbuch, 'paper-lantern': papiernacht, 'one-line': linie, blueprint: bauplan, engraving: kupferstich, 'swiss-motion': schweiz, 'bauhaus-shapes': formen, 'pop-art': popart, 'hologram-hud': hologramm, 'ascii-crt': bildschirm, 'firefly-pointillism': gluehwuermchen, 'art-deco': artdeco, risograph: riso, 'manga-panels': manga, 'midcentury-toon': lehrfilm, 'spy-titles': agentenfilm, 'silhouette-rhythm': schattenrisse, 'iso-infographic': paketweg, 'isometric-picture-book': wimmelhaus, 'stick-explainer': strichmaennchen, 'flat-space-explainer': weltall, 'halftone-dossier': katzenakte, 'circuit-board': platine, 'thermal-camera': waermebild, chalkboard: tafelstunde, 'scratch-film': kratzfilm, woodcut: holzschnitt };
