// Was in einem Stil zu sehen ist, in einem Satz für den Texthelfer: Neue Texte sollen zum Bild passen, nicht nur zum Wunsch.
// Stile, die nur das Produkt zeigen, stehen nicht dabei; dort trägt der Text die Geschichte allein.

const { flach } = require('./hilfen.js');

const ORTE = { gasse: 'eine Gasse', zimmer: 'ein Wohnzimmer', hof: 'ein Hof', bad: 'ein Badezimmer' };
const BEUTE = { zucker: 'einen Zuckerwürfel', wecker: 'einen Wecker', keks: 'einen Keks', kartoffel: 'eine Kartoffel', socke: 'eine Socke', teebeutel: 'einen Teebeutel', tomate: 'eine Tomate', mehltuete: 'eine Mehltüte', kapsel: 'eine Kaffeekapsel' };
const SAGE = { welle: 'Ein kleines Boot kämpft mit einer riesigen Welle.', haus: 'Ein Haus im Schneesturm.', berg: 'Ein Wanderer steigt nachts mit der Laterne auf einen Berg.', fernseher: 'Ein Fernseher nach dem Abspann.' };
const MAENNCHEN = {
  suche: 'Einer reißt den ganzen Schrank aus und findet nichts, der andere sitzt gemütlich da.', wolke: 'Einer steht unter einer Regenwolke, der andere liegt in der Sonne.', berg: 'Einer schiebt einen Stein den Berg hinauf, der andere rollt bergab.',
  rad: 'Einer rennt im Hamsterrad, der andere liegt in der Hängematte.', eis: 'Einer kratzt morgens Eis vom Auto, der andere fährt einfach los.', handy: 'Einem rutscht beim Fahren das Handy weg, dem anderen nicht.', schrank: 'Einer räumt alle Gläser aus, der andere zieht das Fach heraus.'
};
const LEUTE = { tanz: 'Sie tanzen.', weg: 'Sie gehen spazieren.', jubel: 'Sie jubeln.', lauf: 'Sie joggen.', band: 'Sie turnen mit einem Band.' };
const GEGNER = { fleck: 'einen Fleck', tropf: 'einen tropfenden Belag', karton: 'einen Karton' };
const TIER = { katze: 'Eine Katze', hund: 'Ein Hund' };

const BILDER = {
  // mehrere Produkte oder ein fester Ablauf
  duell: 'Zwei Farben treten gegeneinander an, die Zuschauer stimmen ab.', route: 'Eine Linie fährt vom Lager in Deutschland durch eine Stadt bis zur Haustür.', knopf: 'Jemand tippt auf den Warenkorb-Knopf.', mischen: 'Ein Suchbild. Das Produkt ist versteckt.',
  katalog: 'Vier Produkte nacheinander.', liste: 'Eine Liste mit fünf Produkten.', ring: 'Produkte ziehen im Kreis vorbei.', vision: 'Eine Stadt bei Nacht, in jedem Fenster steht ein Produkt.', roentgen: 'Pakete laufen durch ein Röntgengerät. Was ist drin?',
  'transit-map': 'Ein Liniennetz, jede Haltestelle ist ein Produkt.', microgame: 'Vier winzige Spiele, jedes dauert drei Sekunden.', 'assembly-line-diagram': 'Ein Fließband, an jeder Station hilft ein Produkt.', 'silkscreen-poster': 'Ein Plakat, das die Zuschauer auswendig lernen sollen.',
  zerlegt: 'Das Produkt schwebt, Teil für Teil fliegt dazu.', cutaway: 'Das Produkt zerlegt sich von selbst in seine Teile.', anleitung: 'Eine Bedienungsanleitung in drei Schritten.', akte: 'Eine Korkwand wie bei der Polizei, mit Beweisfotos und roten Fäden.',
  'iso-infographic': 'Ein Paket fährt vom Lager in Deutschland bis vor die Haustür.', 'flat-space-explainer': 'Eine einzige Fahrt vom Weltall bis auf den Tisch zu Hause.', 'one-line': 'Eine Linie zeichnet das Produkt. Die Zuschauer raten, was es wird.', 'bauhaus-shapes': 'Kreis, Dreieck und Rechteck setzen sich zum Produkt zusammen.',
  // gemalte Szenen
  'rubber-hose': (c) => `Ein Zeichentrickfilm von 1930. Eine Tasse jagt ${BEUTE[c.ding]} durch die Küche und ist zu langsam. Dann plumpst das Produkt dazwischen.`,
  'cel-anime-80s': 'Eine Nachtfahrt im Auto durch eine Stadt voller Neonlichter.', 'urban-sketch': (c) => `Eine Skizze ohne Farbe: ${ORTE[c.ort]}. Mit dem Produkt kommt die Farbe.`,
  'gilded-illumination': 'Ein Buch aus dem Mittelalter. Ein Ritter sucht nachts etwas, und eine Schnecke trägt es die ganze Zeit auf dem Rücken.', 'stained-glass': 'Ein buntes Glasfenster. Die Sonne geht unter, dann leuchtet darin das Produkt.',
  'pictogram-motion': (c) => (c.panne ? 'Eine Autopanne am Straßenrand, erzählt mit Verkehrsschildern.' : 'Drei Verkehrsschilder: erst eine Warnung, dann ein Gebot, dann ein Verbot.'),
  'silent-film': (c) => (c.prozent ? 'Ein Stummfilm. Ein Mann rennt dem letzten Prozent Akku hinterher.' : 'Ein Stummfilm. Das Produkt hat Beine und läuft weg, ein Mann rennt hinterher. Am Ende hat er es.'),
  'crayon-book': 'Ein Kinderbuch. Unterm Bett wohnt ein liebes Monster, das Kind sieht zu. Am Ende bekommt das Monster das Produkt.', 'paper-lantern': 'Ein Dorf aus Papier, nachts im Schnee. Ein Zug fährt vorbei, und nur ein Fenster ist noch dunkel.',
  woodcut: (c) => `Ein Holzschnitt wie aus einer alten Sage. ${SAGE[c.szene]}`, 'scratch-film': 'Zwei Augen im stockdunklen Keller. Jemand tastet sich vor und stößt an, dann geht das Licht an.',
  'thermal-camera': (c) => `Eine Wärmebildkamera sucht nachts ${c.kulisse === 'kueche' ? 'in der Küche' : 'im Wohnzimmer'} etwas. ${TIER[c.tier]} läuft vorbei, dann geht das Licht an.`,
  'circuit-board': (c) => (c.ziel === 'handy' ? 'Der Strom jagt über eine Platine bis zu einem leeren Handy.' : 'Eine dunkle Platine, auf der ein Bauteil fehlt. Mit dem Produkt fließt der Strom.'),
  'halftone-dossier': (c) => (c.fall === 'tasse' ? 'Eine Katze hat eine Tasse vom Tisch geschubst und steht vor Gericht.' : 'Kommissar Katze ermittelt mit der Lupe. Verdächtig ist, wer da auf dem Tisch steht.'),
  'stick-explainer': (c) => `Zwei Strichmännchen. ${MAENNCHEN[c.szene]}`, 'spy-titles': 'Ein alter Agentenfilm. Verfolgung über die Dächer bei Mondlicht, dann ein geheimer Auftrag.', 'silhouette-rhythm': (c) => `Schwarze Figuren am See vor der Abendsonne. ${LEUTE[c.gruppe]}`,
  'midcentury-toon': 'Ein Lehrfilm von 1955. Ein höflicher Herr mit Fliege zeigt, wie es richtig geht.', risograph: (c) => (c.szene === 'panne' ? 'Ein Radausflug, dann ist der Reifen platt.' : `Ein Radausflug ${c.szene === 'meer' ? 'am Meer' : 'durch die Stadt'}. Am Horizont geht statt der Sonne das Produkt auf.`),
  'manga-panels': (c) => `Ein Manga. Ein Held kämpft gegen ${c.passend ? `${GEGNER[c.gegner]} mit bösem Gesicht` : 'einen Bösewicht'}.`, 'isometric-picture-book': 'Ein Wimmelbild. In einem Haus voller Leute ist das Produkt versteckt.', watercolor: 'Ein Abend auf dem Balkon, in Wasserfarben gemalt. Am Ende geht ein Licht an.',
  'vintage-collage': 'Eine alte Zeitung. Das Produkt wird ausgeschnitten und auf buntes Papier geklebt.', chalkboard: 'Eine Schulstunde. An der Tafel entsteht das Produkt aus Kreide.', 'ascii-crt': 'Ein alter Computer meldet einen Fehler, dann baut sich das Produkt aus Buchstaben auf.'
};

/** Was dieser Film zeigt; cfg sind die Angaben aus seinem Plan. '' heißt: nur das Produkt. */
const imBild = (stil, cfg = {}) => { const b = BILDER[stil]; return typeof b === 'function' ? b(cfg) : b || ''; };

/** Die Geschichte zum Bild, wie die App sie von sich aus erzählt, aus den Texten eines Plans. Ein Einstieg allein ist noch keine. */
const erzaehlt = (texte) => { const l = texte.filter(({ name }) => /^(?:haken|frage|lage|versuch|da|akte\d)$/.test(name)).map(({ vorgabe }) => flach(vorgabe)); return l.length > 1 ? l : []; };

module.exports = { imBild, erzaehlt };
