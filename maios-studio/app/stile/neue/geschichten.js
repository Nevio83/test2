// Kleine Geschichten für die gezeichneten Stile: [Haken, Lage, Auftritt, Kulisse]. Lage, Auftritt und Kulisse nur, wo der Stil sie zeigt.
// Sie passen zu jedem Produkt; vor dem Film wird eingesetzt:
//   $P „Der Wasserkocher“   $N „der Wasserkocher“   $A „den Wasserkocher“   $B „einen Wasserkocher“   $W „Wasserkocher“   $E „Er“   $e „er“   $I „ihn“
// EIGEN gehört zu einem bestimmten Produkt und kommt zuerst, FREI geht mit allen. Der Haken hat höchstens sechs Wörter,
// „|“ bricht die Zeile um. Dieselben Regeln wie in inhalte.js, geprüft in test/inhalte.test.js.

const FREI = {
  impasto: [
    ['Das wird ein|Ölgemälde.', 'Dick aufgetragen,|Strich für Strich.', 'Gemalt? Nein.|Echt.'], ['Frisch gestrichen.|Nicht anfassen.', 'Hier trocknet|gerade was.', 'Trocken.|Und echt.'],
    ['Was malt|der da?', 'Noch sieht man|nur Kleckse.', 'Ach so.|$P!'], ['Hängt das bald|im Museum?', 'Bitte einen Schritt|zurücktreten.', 'Nein, bei dir.|$P.'],
    ['Öl auf Leinwand.|Na ja, fast.', 'Der Maler macht|kurz Pause.', 'Also kommt|$N.']
  ],
  watercolor: [
    ['Ein Abend aus|Wasser und Farbe.', 'Nur eins|fehlt noch.', '$P.'], ['Erst war hier|nur Papier.', 'Dann kam|der Abend.', 'Und dann|$N.'],
    ['Drei Kleckse,|ein Abend.', 'Der vierte|wird besonders.', '$P.'], ['Vorsicht,|noch nass.', 'Die Farbe läuft,|wohin sie will.', 'Fest steht nur|$N.'],
    ['Dieser Abend|verläuft gut.', 'Blau, Rosa|und viel Wasser.', 'Und mittendrin|$N.']
  ],
  'vintage-collage': [
    ['Ausgeschnitten.|Aufgeklebt.', 'Alles hier|ist Papier.', 'Echt ist nur|$N.'], ['Opas Zeitung,|neu gelesen.', 'Zwischen Wetter|und Werbung:', '$P.'],
    ['Schere raus.|Kleber raus.', 'Ein bisschen schief.|Gehört so.', 'Gerade steht nur|$N.'], ['Extrablatt!|Extrablatt!', 'Auf Seite drei|fehlt ein Bild.', 'Gefunden:|$N.'],
    ['Aus alt|wird anders.', 'Drei Zeitungen|haben mitgemacht.', 'Und mittendrin|$N.']
  ],
  'cel-anime-80s': [
    ['Nachts um drei.|Alle schlafen.', 'Nur einer|fährt noch.', 'Ziel erreicht:|$N.'], ['Regen. Neon.|Eine Frage.', 'Was fehlt|in dieser Nacht?', '$P.|Ganz klar.'],
    ['Folge eins:|Die lange Nacht.', 'Die Stadt hält|den Atem an.', 'Da ist $e:|$N.'], ['Motor an.|Musik an.', 'Noch drei Blocks|bis zum Ziel.', 'Angekommen:|$N.'],
    ['Diese Nacht|hat ein Ziel.', 'Augen auf|die Straße.', '$P.|Endlich.']
  ],
  'urban-sketch': [
    ['Dieser Skizze|fehlt die Farbe.', 'Alles grau.|Alles Bleistift.', 'Da kommt|$N.'], ['Erst nur Striche.|Und dann?', 'Der Stift ist fertig,|das Bild nicht.', 'Und dann|$N.'],
    ['Wer hat hier|Farbe geklaut?', 'Alles weg.|Sogar das Blau.', '$P|bringt sie zurück.'], ['Schnell gezeichnet.|Langsam bunt.', 'Kaffee getrunken,|weitergemalt.', 'Dann kam|$N.']
  ],
  'gilded-illumination': [
    ['Der Ritter sucht|einen Schatz.', 'Kein Gold. Kein|Drache. Nichts.', 'Dann fand er|$A.'], ['Ein Ritter|zieht los.', 'Er fand erst mal|gar nichts.', 'Und dann|$A.'],
    ['Es war einmal|ein Ritter.', 'Er hatte alles.|Fast alles.', 'Da brachte man ihm|$A.'], ['Vor 700 Jahren|fehlte etwas.', 'Der Ritter fragte.|Keiner wusste Rat.', 'Er brauchte|$A.']
  ],
  'stained-glass': [
    ['Aus Scherben|wird was.', 'Rot, Blau, Gold|und viel Geduld.'], ['Wer strahlt|denn da?', 'Stück für Stück|aus Glas.'], ['Gleich geht hier|die Sonne unter.', 'Und dann?|Kurz warten.'],
    ['Dieses Fenster|zeigt mehr.', 'Nicht den Garten.|Nicht die Straße.']
  ],
  'crayon-book': [
    ['Das Monster|wünscht sich was.', 'Es ist keine|Schokolade.', 'Es ist|$N!'], ['Unterm Bett|wohnt jemand.', 'Er hat fast alles.|Nur eins nicht.', '$P!'],
    ['Was denkt|ein Monster nachts?', 'Kekse? Nein.|Kinder? Auch nicht.', 'Nur an|$A.'], ['Psst.|Es ist wach.', 'Das Monster hat|heute Geburtstag.', 'Es bekommt|$A!']
  ],
  'paper-lantern': [
    ['Der letzte Zug|bringt etwas mit.', 'Durch Schnee|und Nacht.', '$P.|Bitte schön.'], ['Ein Fenster|ist noch dunkel.', 'Alle anderen|leuchten schon.', 'Da steht jetzt|$N.'],
    ['Eine Stadt|aus Papier.', 'Draußen ist es|ganz still.', 'Und drinnen|$N.'], ['Nächster Halt:|dein Fenster.', 'Der Schaffner|hat was dabei.', 'Es ist|$N.']
  ],
  'silent-film': [
    ['Haltet|$A!', 'Halt! Ich|brauche dich!', 'Endlich|gefangen.'], ['$P|läuft davon!', 'Bleib hier!|Bitte!', 'Und Schluss.|Hab ich dich.'],
    ['Wer rennt|da so?', 'Das ist ja|$N!', 'Erwischt.|Endlich.'],
    ['Potzblitz!|$E ist weg!', 'Stehen bleiben!|Sofort!', 'Na also.|Ab nach Hause.'], ['Das wilde Rennen|beginnt.', 'Links herum!|Nein, rechts!', 'Um Haaresbreite|erwischt.']
  ],
  chalkboard: [
    ['Ruhe bitte.|Wer kennt das?', 'Heute dran:|$N.'], ['Aufpassen.|Das kommt dran.', 'Wir schauen uns|$A an.'], ['Erste Stunde:|$W.', 'Bitte mitschreiben.'],
    ['Wer kommt|an die Tafel?', '$P|meldet sich.']
  ],
  risograph: [
    ['Einmal raus.|Nur so.', 'Moment.|Was ist das?'], ['Sonntag.|Sonne. Rad.', 'Da geht noch|was auf.'], ['Immer der Sonne|nach.', 'Das ist gar nicht|die Sonne.'], ['Kette geölt.|Abfahrt.', 'Am Horizont.|Schau mal.'], ['Schneller als|der Alltag.', 'Kurz gucken.|Was ist das?']
  ],
  woodcut: [
    ['Eine Sage|aus Holz.', 'Es stürmt|seit sieben Tagen.', 'Dann kam|$N.', 'welle'], ['Geschnitzt?|Schau genau hin.', 'Es schneit.|Keiner geht raus.', 'Und drinnen|$N.', 'haus'], ['Hinterm Berg|wartet etwas.', 'Der Weg ist lang.|Die Nacht auch.', 'Oben steht|$N.', 'berg'],
    ['Lauter Splitter.|Was wird das?', 'Das Boot ist klein.|Die Welle nicht.', 'Alles fügt sich:|$N.', 'welle'], ['Der Meister|schnitzt noch.', 'Einer läuft noch.|Mit Laterne.', 'Angekommen:|$N.', 'berg']
  ],
  'circuit-board': [['Hier fehlt|ein Bauteil.', 'Nichts leuchtet.|Nichts läuft.'], ['Kein Strom.|Kein Plan.', 'Irgendwo fehlt|ein Stück.'], ['Fehler.|Ein Teil fehlt.', 'Wer kann|das reparieren?'], ['Wo bleibt|der Strom?', 'Er wartet unten|auf jemanden.'], ['Diese Platine|braucht Hilfe.', 'Einmal bitte|einstecken.']],
  'halftone-dossier': [['Wer steht da|auf dem Tisch?'], ['Ein Fall für|Kommissar Katze.'], ['Verdächtig.|Sehr verdächtig.'], ['Die Spur führt|auf diesen Tisch.'], ['Psst. Hier wird|ermittelt.'], ['Niemand verlässt|den Raum.']],
  'thermal-camera': [
    ['Was versteckt|sich da?', 'Im Dunkeln sieht man|nur Umrisse.', 'Licht an:|$N.'], ['Kamera an.|Was ist das?', 'Es bewegt sich nicht.|Es ist da.', '$P.|Ach so.'],
    ['Findest du es|im Dunkeln?', 'Kleiner Tipp:|genau in der Mitte.', '$P!'], ['Nachts im Haus.|Wer ist da?', 'Kein Einbrecher.|Keine Katze.', 'Nur|$N.']
  ],
  'one-line': [['Eine Linie.|Erkennst du es?'], ['Der Stift setzt|nicht ab.'], ['Was wird|das hier?'], ['Ein Strich.|Drei Tipps.'], ['Rate mal,|was das wird.']],
  'bauhaus-shapes': [['Kreis. Dreieck.|Rechteck.', 'Und zusammen?'], ['Drei Formen.|Ein Ding.', 'Welches?'], ['Bauklötze|für Große.', 'Was wird das?'], ['Alles fing|mit Formen an.', 'Und jetzt?'], ['Rund. Eckig.|Spitz.', 'Alles auf einmal?']],
  'stick-explainer': [
    ['Einer schiebt.|Einer rollt.', 'Bergauf mit Stein.|Warum nur?', null, 'berg'], ['Regen oder Sonne?|Such dir was aus.', 'Er hat sich|vertan.', null, 'wolke'], ['Wer sucht,|der sucht lange.', 'Schrank auf.|Alles raus.', null, 'suche'],
    ['Einer rennt.|Einer liegt.', 'Immer im Kreis.|Er kommt nie an.', null, 'rad'], ['Zwei Leute.|Ein Problem.', 'Der eine|macht es so.'], ['Wer hat es|leichter?', 'Der hier|nicht.']
  ],
  // Schilder: [Warnung, Gebot, Verbot, Zeichen auf den drei Schildern]
  'pictogram-motion': [
    ['Achtung.|Langeweile.', 'Gähnen auf 3 km.', 'Einschlafen verboten.', 'emoji-expressionless hourglass-split moon-stars'], ['Vorsicht.|Gleich passiert was.', 'Bitte anhalten.', 'Weiterwischen verboten.', '#! stoplights hand-index-thumb'],
    ['Nächste Ausfahrt:|gute Idee.', 'Noch 100 Meter.', 'Umdrehen verboten.', 'lightbulb geo-alt arrow-90deg-down'], ['Stau auf|der Einkaufsliste.', 'Nichts geht weiter.', 'Hupen verboten.', 'cart3 clock megaphone'],
    ['Augen auf.|Kommt gleich.', 'Geradeaus gucken.', 'Blinzeln verboten.', 'eye arrow-up eyeglasses'], ['Kein Schild.|Kein Plan.', 'Wo lang jetzt?', 'Raten verboten.', 'question-lg arrow-left-right emoji-dizzy']
  ],
  'silhouette-rhythm': [['Abends am See.|Alle sind da.', 'Nur eins|fehlt noch.'], ['Worauf warten|die alle?', 'Gleich.|Nur Geduld.'], ['Die Sonne geht.|Keiner geht heim.', 'Da kommt|noch was.'], ['Feierabend|am Wasser.', 'Und wer|kommt da?']],
  'isometric-picture-book': [['Findest du|$A?', 'Schau genau hin.|Drei, zwei, eins.'], ['Wo steckt|$N?', 'Kleiner Tipp:|gleich da.'], ['Ein Haus.|Ein Versteck.', 'Wo steht|$N?'], ['Suchspiel:|$W.', 'Du hast|drei Sekunden.']],
  'flat-space-explainer': [['Irgendwo da unten|fehlt noch was.'], ['Bitte anschnallen.|Wir landen.'], ['Von ganz oben|bis zu dir.'], ['Achtung, Erde.|Lieferung.'], ['Einmal zu dir,|bitte.']]
};

/** Stile, deren Bild zur Geschichte gehört (Ritter, Zug, Verfolgungsjagd …): Hier kommt die Geschichte des Produkts nie dazwischen. */
const BILD = new Set(['gilded-illumination', 'crayon-book', 'paper-lantern', 'silent-film', 'woodcut', 'cel-anime-80s', 'urban-sketch', 'isometric-picture-book', 'flat-space-explainer', 'thermal-camera', 'one-line', 'bauhaus-shapes']);

const EIGEN = {
  impasto: { 83: [['Dieses Bild|kann leuchten.', 'Erst kommt|die Nacht.', 'Dann kommt|das Licht.']], 85: [['Das wird ein|Ölgemälde.', 'Mit Öl kennt|sie sich aus.', 'Gemalt? Nein.|Echt.']], 92: [['Das wird ein|Stillleben.', 'Erst die Tassen,|dann das Wasser.', 'Gemalt? Nein.|Echt.']] },
  watercolor: Object.fromEntries([83, 87, 114, 113, 78, 95].map((id) => [id, [['Ein Abend aus|Wasser und Farbe.', 'Nur das Licht|fehlt noch.', '$P.']]])),
  'vintage-collage': { 92: [['Grüner Tee|mag kein Kochen.', 'Kochen? Raten?|Beides nicht.', 'Einfach aufs|Thermometer sehen.']], 107: [['Diese Uhr|baust du selbst.', 'Geklebt ist|nur dieses Bild.', 'Die Uhr wird|gesteckt.']], 108: [['Diese Lok kommt|in Einzelteilen.', 'Geklebt ist|nur dieses Bild.', 'Die Lok wird|gesteckt.']] },
  'cel-anime-80s': { 61: [['Einsteigen.|Mehr nicht.', 'Und das Kabel?|Liegt daheim.', 'Verbunden.|Ohne Kabel.']], 62: [['Er greift|von selbst zu.', 'Hände ans Lenkrad.|Und das Handy?', 'Zack.|Sitzt und lädt.']] },
  'urban-sketch': Object.fromEntries([[56, 'Bad'], [91, 'Bad'], [93, 'Haus'], [100, 'Zimmer'], [101, 'Sofa'], [117, 'Bad'], [119, 'Bad']].map(([id, o]) => [id, [[`Dieses ${o} hat|keine Farbe mehr.`, 'Alles grau.|Alles Bleistift.', 'Wo $e hinkommt,|kommt Farbe rein.', { Haus: 'hof', Bad: 'bad' }[o] || 'zimmer']]])),
  'gilded-illumination': Object.fromEntries([78, 87, 113].map((id) => [id, [['Der Ritter sucht|seinen Schlüssel.', 'Dabei ist es|stockdunkel.', 'Dann geht|das Licht an.']]])),
  'stained-glass': Object.fromEntries([83, 87, 114, 113, 78, 95].map((id) => [id, [['Die Sonne geht.|Wer leuchtet jetzt?', 'Erst wird es|dunkel.']]])),
  risograph: { 63: [['Reifen platt?|Ganz ruhig.', 'Der Reifen|ist platt.', null, 'panne']] },
  woodcut: { 107: [['Diese Uhr|baust du selbst.', 'Serie zu Ende|geschaut.', 'Teil für Teil|stecken.', 'fernseher']], 108: [['Diese Lok kommt|in Einzelteilen.', 'Draußen ist es|dunkel.', 'Teil für Teil|zur Lok.', 'haus']] },
  'crayon-book': { 83: [['Unterm Bett|wohnt jemand.', 'Das Monster hat|Angst im Dunkeln.', 'Licht aus.|Wellen an.']], 113: [['Unterm Bett|wohnt jemand.', 'Das Monster hat|Angst im Dunkeln.', 'Jetzt leuchtet|sein Kopf.']] },
  'paper-lantern': { 83: [['Alle Fenster hell.|Nur deins nicht.', 'Hier fehlt|eine kleine Lampe.', 'Schirm ab,|Wellen an.']], 87: [['Überall Licht.|Nur bei dir nicht.', 'Da steht nur|eine leere Flasche.', 'Aufstecken,|antippen.']], 108: [['Nächster Halt:|dein Tisch.', 'Durch Schnee|und Nacht.', 'Diese Lok|baust du selbst.']] },
  'silent-film': Object.fromEntries([[65, 'Einfach|ablegen.'], [68, 'Sieben auf|einen Streich.'], [96, 'Drei Geräte.|Ein Akku.'], [97, 'Einfach|anstecken.']].map(([id, da]) => [id, [['Das letzte Prozent|haut ab!', 'Halt! Ich|brauche dich!', da]]])),
  chalkboard: {
    91: [['Wie macht Schall|eine Brille sauber?', 'Ultraschall läuft durch das Wasser.', 'Winzige Bläschen entstehen und platzen. Dabei löst sich der Schmutz.', 'Achtzehn Zeitstufen, und die Heizfunktion hilft mit.']],
    77: [['Wie viel wiegt|nur das Mehl?', 'Leere Schüssel auf die Waage, dann Tara drücken.', 'Die Anzeige steht auf null. Jetzt zählt nur das Mehl.', 'Sie wiegt bis zehn Kilo, aufs Gramm genau.']],
    84: [['Wo kommt keine|Bürste hin?', 'Zwischen den Zähnen ist es eng. Die Borsten sind zu dick.', 'Ein Wasserstrahl passt durch und spült den Rest heraus.', 'Vier Modi, kabellos und leise.']]
  },
  'thermal-camera': Object.fromEntries([56, 81, 92, 115, 120].map((id) => [id, [['Was ist da|so heiß?', 'Alles kalt. Nur|eine Stelle nicht.', '$P.']]]))
};

const GROSS = { der: ['Der', 'der', 'den', 'einen', 'Er', 'er', 'ihn'], die: ['Die', 'die', 'die', 'eine', 'Sie', 'sie', 'sie'], das: ['Das', 'das', 'das', 'ein', 'Es', 'es', 'es'] };
/** Setzt das Produkt in einen Satz ein. */
function setzeEin(satz, { der, wort }) {
  const [P, N, A, B, E, e, I] = GROSS[der];
  return satz.replace(/\$([PNABWEeI])/g, (_, z) => ({ P: `${P} ${wort}`, N: `${N} ${wort}`, A: `${A} ${wort}`, B: `${B} ${wort}`, W: wort, E, e, I })[z]);
}

const eigene = (stil, id) => (EIGEN[stil] || {})[id] || [];
/** Alle Geschichten eines Stils für ein Produkt, die eigenen zuerst. */
const geschichten = (stil, i, id) => [...eigene(stil, id), ...(FREI[stil] || [])].filter((g, n, l) => l.findIndex((q) => q[0] === g[0]) === n).map((g) => g.map((s) => s && setzeEin(s, i)));

module.exports = { FREI, EIGEN, BILD, setzeEin, eigene, geschichten };
