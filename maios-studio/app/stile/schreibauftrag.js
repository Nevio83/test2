// Womit der Texthelfer (kern/schreiber.js) gefragt wird und was von seiner Antwort übrig bleibt. Hier rechnet kein Modell.
// Er erzählt die Geschichte des Produkts so nach, wie es sich der Nutzer wünscht. Was er über das Produkt behauptet, muss im Shop
// stehen, sonst fällt der Satz weg und der bisherige bleibt.

const inhalte = require('./inhalte.js');
const mehr = require('./mehr.js');
const { flach } = require('./hilfen.js');
const { imBild } = require('./imbild.js');

/**
 * Zeilen der Antwort in der Reihenfolge, in der sie entstehen: [Name, Zeichen, die er schreiben darf, Zeichen, die der Film verträgt].
 * Die Idee kommt nicht in den Film. Mit ihr überlegt sich das Modell zuerst eine ganze Geschichte, sonst passen die Sätze nicht zusammen.
 */
const FELDER = [
  ['Idee', 170, 170], ['1', 52, 44], ['2', 52, 44], ['3', 52, 44], ['4', 52, 44], ['Lage', 60, 46], ['Problem', 60, 46], ['Versuch', 60, 46], ['Wende', 60, 46], ['Schluss', 64, 52], ['Stimme', 150, 130], ['Stimme 2', 120, 100]
];
const EINSTIEGE = ['1', '2', '3', '4'], LANG = Object.fromEntries(FELDER.map(([n, l]) => [n, l])), PLATZ = Object.fromEntries(FELDER.map(([n, , l]) => [n, l]));

/**
 * So muss die Antwort aussehen, Zeile für Zeile (GBNF, llama.cpp). Der Name der ersten steht dann schon da, das Leerzeichen dahinter
 * nicht: Es gehört für das Modell zum nächsten Wort, ohne es fängt es mit Unsinn an.
 */
const form = (zeilen) => `root ::= ${zeilen.map((n, i) => `"${i ? `${n}:` : ''} " [A-ZÄÖÜ] [^\\n]{3,${LANG[n]}} "\\n"`).join(' ')}`;

/** Welche Zeile zu welchem Text im Drehbuch wird (stile/regie.js). Angaben, Tipps und Schritte stehen nicht dabei: Die bleiben, wie sie sind. */
const WIRD = { lage: 'Problem', da: 'Wende', versuch: 'Versuch', jubel: 'Schluss', akte1: 'Lage', akte2: 'Problem', akte3: 'Versuch', akte4: 'Wende', akte5: 'Schluss', sagt1: 'Stimme', sagt2: 'Stimme 2' };

/** Hier passt nur ein neuer Einstieg; der Rest gehört zum Bild. Im Rätsel und im Wissensvideo hängt auch der Einstieg an den Fakten. */
const NUR_EINSTIEG = new Set(['duell', 'route', 'katalog', 'liste', 'ring', 'vision', 'roentgen', 'transit-map', 'microgame', 'assembly-line-diagram', 'silkscreen-poster']), NUR_STIMME = new Set(['raetsel', 'wissen']);

const SYSTEM = `Du schreibst die Texte für kurze deutsche Videos. Du bekommst ein Produkt, seine Geschichte und einen Wunsch. Erzähl dieselbe Geschichte neu: Problem und Lösung bleiben, aber Ort, Leute und Ton passen zum Wunsch. Steht da, was im Bild zu sehen ist, dann spielt die Geschichte genau dort, und die Figuren im Bild erleben den Wunsch.

Thema: worum es geht. Im Bild: was die Zuschauer sehen.
Idee: die ganze Geschichte in einem Satz, mit einem kleinen Dreh am Ende.
1 bis 4: vier ganz verschiedene erste Sätze mit 2 bis 6 Wörtern. Sie machen neugierig und verraten das Produkt nicht.
Lage: wo und wann. Problem: was schiefgeht. Versuch: was nicht klappt. Wende: Das Produkt hilft. Schluss: wie es ausgeht. Jeder Satz hat 3 bis 7 Wörter.
Stimme und Stimme 2: was der Sprecher über das Produkt sagt, je ein bis zwei kurze Sätze.

So schreibst du: einfaches, richtiges Deutsch, wie man es wirklich sagt. Du statt Sie. Kleine Szenen mit echten Dingen statt Werbesprüche. Behaupte nichts über das Produkt, was nicht dasteht.`;

/** Vorbilder für das Modell. Keins der Produkte gibt es im Shop, damit es nichts davon abschreiben kann. */
const BEISPIELE = [
  ['der Toaster, in der Küche', 'er', 'Zwei breite Schlitze, sechs Stufen. Auf dem Aufsatz werden Brötchen warm.', 'Morgens in der Küche. Das Brötchen ist steinhart. Kurz in die Pfanne? Auf den Aufsatz legen. Dann knackt es wieder.', 'Das Brötchen von gestern.', 'frecher, für eine WG', [
    'In der WG ist nur noch ein steinhartes Brötchen da, und erst als es wieder knackt, wollen es alle.',
    'Wer hat das Brot vergessen?', 'Vier Leute, ein Brötchen.', 'Frühstück um halb drei.', 'Das Brötchen ist von Freitag.',
    'Sonntag, halb drei, WG-Küche.', 'Das letzte Brötchen ist steinhart.', 'Jonas klopft damit auf den Tisch.', 'Ab damit auf den Toaster.', 'Jetzt wollen es plötzlich alle.',
    'Auf dem Aufsatz werden alte Brötchen wieder warm. Für die Scheiben hat er zwei breite Schlitze.', 'Sechs Stufen. Die letzte heißt bei uns Jonas.']],
  ['der Schlüsselfinder, zu Hause', 'er', 'Er hängt am Schlüsselbund. Drückst du auf die Fernbedienung, piept er.', 'Kurz vor der Arbeit. Der Schlüssel ist weg. Alle Jacken durchsuchen? Auf den Knopf drücken. Es piept unterm Sofa.', 'Wo ist er diesmal?', 'wie ein Krimi', [
    'Ein Kommissar sucht den Schlüssel wie einen Täter und findet ihn am Ende im Kühlschrank.',
    'Der Schlüssel ist weg.', 'Tatort: Flur, sieben Uhr.', 'Alle haben ein Alibi.', 'Wo waren Sie gestern Abend?',
    'Montag, sieben Uhr, im Flur.', 'Vom Schlüssel fehlt jede Spur.', 'Die Manteltaschen schweigen.', 'Ein Druck, und es piept.', 'Er lag im Kühlschrank.',
    'Der Zeuge hängt am Schlüsselbund. Auf Knopfdruck piept er, bis du ihn gefunden hast.', 'Fall gelöst. Nur die Butter weiß, wie er dahin kam.']],
  ['die Thermoskanne, unterwegs', 'sie', 'Tee bleibt darin zwölf Stunden heiß. Der Deckel ist zugleich der Becher.', 'Draußen im Wald. Der Tee ist längst kalt. Schneller trinken? Die Kanne einpacken. Noch nach Stunden heiß.', 'Zwölf Stunden. Noch heiß.', 'ruhig, mit Opa im Wald', [
    'Opa friert auf der Bank im Wald, bis die Kanne aus dem Rucksack kommt und keiner mehr reden muss.',
    'Opa kennt jede Bank.', 'Nebel, Laub und Opa.', 'Hörst du das?', 'Erst die Bank, dann der Tee.',
    'Herbst, der Wald ist ganz still.', 'Opas Hände sind kalt.', 'Er pustet in die Handschuhe.', 'Da kommt die Kanne aus dem Rucksack.', 'Zwei Becher, kein Wort.',
    'Morgens gekocht, nachmittags noch heiß. Zwölf Stunden hält sie den Tee warm.', 'Der Deckel ist der Becher. Den ersten bekommt Opa.']],
  ['der Saugroboter, zu Hause', 'er', 'Er fährt von selbst durchs Zimmer und saugt auf, was herumliegt. Danach fährt er zurück zur Station.', 'Es klingelt gleich. Überall liegen Krümel. Schnell den Besen holen? Den Roboter losschicken. Er saugt, du räumst auf.', 'Es klingelt gleich.', 'lustig, die Schwiegermutter kommt', [
    'Die Schwiegermutter kommt gleich, überall liegen Krümel, und am Ende sucht sie und findet keinen.',
    'Sie klingelt in zwanzig Minuten.', 'Bitte nicht unter den Tisch schauen.', 'Wer hat hier gefrühstückt?', 'Schnell, sie parkt schon.',
    'Samstag, gleich kommt Besuch.', 'Unterm Tisch liegt das halbe Frühstück.', 'Teppich drüber? Das merkt sie.', 'Also darf der Roboter ran.', 'Sie sucht Krümel. Sie findet keine.',
    'Er fährt allein durchs Zimmer und saugt auf, was herumliegt. Du kochst in der Zeit Kaffee.', 'Danach fährt er zurück zur Station, als wäre nichts gewesen.']],
  ['der Rucksack, unterwegs', 'er', 'Das Fach für den Laptop ist gepolstert. Der Reißverschluss sitzt hinten am Rücken.', 'Morgens am Bahnhof. Der Laptop rutscht unterm Arm weg. Fester klemmen? Alles in den Rucksack. Beide Hände sind frei.', 'Beide Hände voll?', 'wie ein Fußballkommentar, für Studenten', [
    'Eine Studentin rennt zum Zug wie eine Stürmerin zum Tor, und fast fällt ihr dabei der Laptop herunter.',
    'Noch acht Sekunden zu spielen.', 'Sie läuft auf Gleis drei.', 'Das wird ganz eng.', 'Die Türen gehen gleich zu.',
    'Gleis drei, Nachspielzeit.', 'Der Laptop rutscht unterm Arm weg.', 'Sie klemmt nach. Er rutscht wieder.', 'Wechsel: Der Rucksack kommt rein.', 'Drin! Und die Tür geht zu.',
    'Das Laptopfach ist gepolstert, der Reißverschluss sitzt hinten am Rücken. Ganz starke Abwehr.', 'Beide Hände frei, und der Kaffee lebt auch noch.']],
  ['der Lichtwecker, im Dunkeln', 'er', 'Er wird vor dem Klingeln langsam heller, wie ein Sonnenaufgang. Sieben Weckklänge.', 'Winter, sechs Uhr. Es ist stockdunkel. Noch fünf Minuten? Der Wecker wird langsam hell. Wach, bevor es klingelt.', 'Sechs Uhr. Stockdunkel.', 'kürzer und direkter', [
    'Jemand will im dunklen Winter einfach nicht aufstehen und ist dann doch wach, bevor es klingelt.',
    'Sechs Uhr. Muss das sein?', 'Noch fünf Minuten.', 'Erst hell, dann laut.', 'Der Winter kann mich mal.',
    'Winter, sechs Uhr.', 'Draußen ist es dunkel.', 'Dreimal weitergeschlafen.', 'Jetzt wird es langsam hell.', 'Wach, bevor es klingelt.',
    'Er wird vor dem Klingeln langsam heller, wie ein Sonnenaufgang.', 'Sieben Klänge zur Auswahl. Fertig.']],
  ['der Akkuschrauber, in Garage und Werkstatt', 'er', 'Zwei Gänge und vorne ein Licht. Dreißig Bits sind dabei.', 'Das Regal liegt in Teilen da. Vierzig Schrauben. Alles von Hand drehen? Den Akkuschrauber nehmen. Das Regal steht.', 'Vierzig Schrauben. Und jetzt?', 'für ein Paar, das gerade zusammengezogen ist', [
    'Ein Paar steht nachts in der neuen Wohnung vor einem zerlegten Bett und will nur noch schlafen.',
    'Erste Nacht, noch kein Bett.', 'Vierzig Schrauben bis zum Schlafen.', 'Die Nachbarn kennen uns schon.', 'Links fest, sagt sie. Rechts, sagt er.',
    'Elf Uhr nachts, überall Kartons.', 'Das Bett liegt noch in Teilen.', 'Mit dem Buttermesser? Nein.', 'Da taucht der Akkuschrauber auf.', 'Das Bett steht. Gute Nacht, ihr zwei.',
    'Zwei Gänge, und vorne ein Licht. So triffst du die Schraube auch zwischen den Kartons.', 'Dreißig Bits sind dabei. Das Buttermesser hat frei.']],
  ['das Radio, in der Küche', 'es', 'Ein großer Knopf für die Lautstärke, vier Tasten für die Lieblingssender.', 'Sonntag in der Küche. Das alte Radio rauscht nur. An der Antenne drehen? Das neue hinstellen. Ein Druck, der Sender läuft.', 'Hörst du das Rauschen?', 'als Geschenk für Oma, herzlich', [
    'Oma sagt, sie braucht nichts, und dann tanzt sie in der Küche zu ihrem Lieblingssender.',
    'Oma wird achtzig.', 'Oma sagt: Ich brauche nichts.', 'Ihr Radio rauscht seit März.', 'Und dann hat sie getanzt.',
    'Sonntag, Kuchen bei Oma.', 'Ihr Radio rauscht nur noch.', 'Opa dreht seit Ostern an der Antenne.', 'Dann packt sie das neue aus.', 'Und Oma tanzt in der Küche.',
    'Ein großer Knopf für laut und leise, vier Tasten für ihre Lieblingssender.', 'Einmal drücken, und der richtige Sender läuft. Opa darf auch mal.']],
  ['der Regenschirm, unterwegs', 'er', 'Er passt in die Handtasche und klappt auf Knopfdruck auf.', 'Mitten in der Stadt. Es fängt an zu schütten. Unterstellen und warten? Auf den Knopf drücken. Trocken bis nach Hause.', 'Nass bis auf die Socken?', 'lustig, im Urlaub mit der ganzen Familie', [
    'Familie Fuchs fährt endlich ans Meer, es regnet jeden Tag, und Papa Fuchs liegt trotzdem im Liegestuhl.',
    'Familie Fuchs will ans Meer.', 'Sind wir bald da?', 'Papa Fuchs hat Sonne versprochen.', 'Sieben Füchse, ein Handtuch.',
    'Erster Urlaubstag bei Familie Fuchs.', 'Es regnet seit dem Frühstück.', 'Mit dem Eimer auf dem Kopf?', 'Klick, da geht der Schirm auf.', 'Papa liegt trotzdem im Liegestuhl.',
    'Er passt in die Handtasche und klappt auf Knopfdruck auf. Sogar mit Pfoten.', 'Und wenn die Sonne kommt, verschwindet er wieder in der Tasche.'], 'Ein Kinderbuch. Im Wald wohnt ein Fuchs, am Ende steht er unter dem Produkt.'],
  ['die Trinkflasche, beim Sport', 'sie', 'Ein Liter passt rein. Sie hält dicht, der Strohhalm lässt sich ausklappen.', 'Nach dem Training. Die Flasche läuft in der Tasche aus. Ein Handtuch drumwickeln? Deckel zu und dicht. Die Tasche bleibt trocken.', 'Team Blau oder Team Rot?', 'frech, für Geschwister', [
    'Zwei Geschwister streiten um eine Flasche, bis jeder seine eigene Farbe hat, und finden dann etwas Neues zum Streiten.',
    'Blau ist meine. Finger weg.', 'Rot gewinnt, sagt mein Bruder.', 'Wer hat recht, er oder ich?', 'Zwei Geschwister, ein Streit.',
    'Nach dem Training, in der Umkleide.', 'Wem gehört hier welche Flasche?', 'Name drauf? Schon abgewaschen.', 'Eine in Blau, eine in Rot.', 'Jetzt streiten wir über Socken.',
    'Ein Liter passt rein, und zum Trinken klappst du den Strohhalm aus.', 'Sie hält dicht, auch wenn mein Bruder die Tasche wirft.'], imBild('duell')]
];

const zeilen = (saetze) => saetze.map((s, i) => `${FELDER[i][0]}: ${s}\n`).join('');

const ORT = {
  bad: 'im Bad', sport: 'beim Sport', auto: 'im Auto', garage: 'in Garage und Werkstatt', schreibtisch: 'am Schreibtisch', wohnen: 'zu Hause', kueche: 'in der Küche', schlafen: 'im Dunkeln', garten: 'draußen', unterwegs: 'unterwegs'
};
const PRONOMEN = { der: 'er', die: 'sie', das: 'es' };

const text = (produkt, er, kann, geschichte, einstieg, wunsch, bild) => [`Produkt: ${produkt}`, `Das kann ${er}: ${kann}`, ...(geschichte ? [`Geschichte bisher: ${geschichte}`] : []), `Einstieg bisher: ${einstieg}`, ...(bild ? [`Im Bild: ${bild}`] : []), `Wunsch: ${wunsch}`].join('\n');

/** Damit fängt jede Antwort an: mit dem Wunsch und dem, was im Bild zu sehen ist. */
const thema = (wunsch, bild) => `Thema: ${wunsch[0].toUpperCase()}${wunsch.slice(1).replace(/[.!?\s]+$/, '')}.\n${bild ? `Im Bild: ${bild}\n` : ''}`;

/** Das Gespräch, mit dem jeder Auftrag anfängt: [[Frage, Antwort], …]. */
const VORSPANN = BEISPIELE.map(([p, er, kann, g, e, w, antwort, bild]) => [text(p, er, kann, g, e, w, bild), thema(w, bild) + zeilen(antwort)]);

/** Die kleine Geschichte, nach der das Modell erzählen soll: die, aus der die Texte von jetzt stammen, sonst irgendeine der drei des Produkts. */
function geschichte(ids, zufall, jetzt = {}) {
  const alle = [inhalte[ids[0]].akte, ...((mehr[ids[0]] || {}).akten || [])], da = Object.values(jetzt).map(flach);
  return alle.find((g) => g.some((s) => da.includes(flach(s)))) || alle[zufall % alle.length];
}

/** Die Frage an das Modell. bild: was der Film zeigt (imbild.js); saetze: Geschichte, wie er sie bisher erzählt, ohne sie die des Produkts. */
function frage({ ids, bild, wunsch, saetze, einstieg }) {
  const [erstes] = ids, i = inhalte[erstes], e = flach(einstieg || i.hooks[0]);
  if (ids.length === 1) return text(`${i.der} ${i.wort}, ${ORT[i.ort]}`, PRONOMEN[i.der], i.sagt.join(' '), (saetze || i.akte).map(flach).join(' '), e, wunsch, bild);
  const einige = ids.slice(0, 5).map((id) => inhalte[id]);
  return text(einige.map((x) => `${x.der} ${x.wort}`).join(', '), 'alles zusammen', einige.map((x) => `${x.wort}: ${x.fakten[0]}`).join('. ') + '.', '', e, wunsch, bild);
}

/**
 * Was von der Antwort schon dasteht, bevor das Modell mit der Zeile ab weitermacht: der Wunsch, die Idee und alles, was der Film davor erzählt.
 * jetzt: { haken, lage, akte1, … } sind seine Texte von jetzt. Ohne Idee ist es die bisherige Geschichte.
 */
function anfang(ab, { ids, bild, wunsch, idee, jetzt = {}, saetze }) {
  const da = { Idee: idee || (saetze || inhalte[ids[0]].akte).map(flach).join(' '), 1: jetzt.haken, ...Object.fromEntries(Object.entries(WIRD).map(([n, z]) => [z, jetzt[n]]).filter(([, t]) => t)) };
  const davor = FELDER.map(([n]) => n).slice(0, FELDER.findIndex(([n]) => n === ab)).filter((n) => da[n]);
  return `${thema(wunsch, bild)}${davor.map((n) => `${n}: ${flach(da[n])}\n`).join('')}${ab}:`;
}

/** Damit auch derselbe Wunsch jedes Mal eine andere Geschichte ergibt. */
const ZUTATEN = [
  'an einem Montagmorgen', 'aus der Sicht des Nachbarn', 'mit einer Familie und zwei Kindern', 'an einem Regentag', 'in einer WG', 'am Freitagabend', 'jemand hat es eilig', 'gleich kommt Besuch', 'mit einem Paar, das gerade zusammengezogen ist', 'nachts um halb eins', 'mit einem Hund',
  'am ersten Tag im Urlaub', 'mit trockenem Humor', 'mit zwei Freundinnen', 'beim Umzug', 'am Geburtstag', 'im Winter', 'an einem heißen Sommertag', 'mit Opa', 'kurz vor der Arbeit'
];

// ---- Was darf stehen bleiben? ----

const TABU = /streng limitiert|nur noch \d|bestseller|garant|perfekt|revolution|unglaublich|heilt|heilung|heilsam|schmerz|tut (?:so |mir |dir |ihm |ihr )?weh|wehtut|krampf|verspann|muskelkater|therap|\barzt|gesünder|gesundheit|beste[rsn]?\b|einzigartig|günstig|billig|rabatt|reduziert|statt \d|testsieger|gratis|kostenlos|für immer|\bewig|nie wieder|nie mehr|100 ?%|hundert prozent|das ist kein\w* [^.]{2,30}, (?:das|es) ist|€|\beuro\b|\bcent\b|https?:|www\.|\.com|@|#/i;
/** Was in keine Werbung gehört, auch nicht im Scherz. */
const UNPASSEND = /leiche|leichnam|\bsarg|\bsärge|\bgrab\b|\bmord|mörder|\bblut|selbstmord|suizid|umbring|erschieß|erstech|erwürg|\bwaffe|\bmesserstich|\bdroge|besoffen|betrunken|\bnackt|\bsex|porno|scheiß|\bkack|\barsch|\bfick|\bfuck|\bhure|\bnutte|\bnazi|\bidiot|\bbehinder|\bfette? (?:frau|sau|kuh)|terror|\bbombe|\bkrieg(?:e|s)?\b|gott|jesus|allah|politik/i;
/**
 * Fremde Marken gehören nicht in unsere Werbung. Stehen bleiben sie nur, wenn der Shop sie beim Produkt nennt („für CarPlay“); der Wunsch
 * allein reicht nicht. Namen, die auch gewöhnliche Wörter sind (Golf, Ring, Tempo, Cola), fehlen mit Absicht.
 */
const MARKE = new RegExp(`(?<![a-zäöüß])(?:${[
  // auch als Anfang eines längeren Worts: „Netflixabend“
  'netflix|spotify|youtube|tiktok|tik tok|instagram|facebook|whatsapp|snapchat|pinterest|google|disney|paypal|klarna|zalando|ebay|airbnb|playstation|xbox|nintendo|minecraft|fortnite|pok[eé]mon|playmobil|lego',
  'iphone|ipad|airpods|macbook|samsung|huawei|xiaomi|microsoft|carplay|android|dyson|thermomix|tupper|nespresso|tchibo|starbucks|mcdonald|burger king|coca[- ]?cola|pepsi|red ?bull|nutella|haribo|milka|ikea|lidl|rewe|edeka|hornbach',
  'adidas|birkenstock|ferrari|porsche|mercedes|volkswagen|tesla|lufthansa|ryanair|star wars|harry potter|super mario|mario kart|spider-?man|batman|superman',
  // nur als ganzes Wort
  `(?:apple|amazon|barbie|sky|dazn|twitch|tinder|alexa|siri|sony|bosch|makita|miele|philips|tefal|aldi|kik|nike|puma|gucci|prada|rolex|bmw|audi|vw|opel|ford|uber|dhl|hermes|marvel|kleenex|chatgpt|tesa)(?![a-zäöüß])`
].join('|')})`, 'gi');
/** Nennt der Satz eine Marke, die beim Produkt nicht steht? */
const fremdeMarke = (t, quelle) => (t.match(MARKE) || []).some((m) => !quelle.toLowerCase().includes(m.toLowerCase()));
/** Eigenschaften und Gefahren, die nur stehen bleiben, wenn der Shop oder der Wunsch sie nennt. */
const NUR_BELEGT = [
  /flamme|offene\w* feuer|in brand|brennt (?:ab|lichterloh)|explo/i,
  /wasserdicht|wasserfest/i, /solar/i, /bluetooth/i, /edelstahl/i, /silikon/i, /\bleder/i, /spülmaschin/i, /magnet/i, /faltbar|zusammenklapp/i, /dimm/i, /timer|zeitschalt/i, /fernbedien/i, /bakteri|keim|viren|steril|desinf/i, /chemie|chemisch/i, /umwelt|nachhaltig|klima/i,
  /strom ?spar|spart|sparsam|unnötig\w* strom|stromverbrauch|stromkosten|effizien/i, /vitamin|kalorie|fettarm/i, /automatisch/i, /\bled\b/i, /usb/i, /sensor/i, /turbo/i
];
/** Hier ist auch das eine Behauptung. Davor erzählt der Film noch, was los ist: „Akku bei zwei Prozent.“ */
const AUFLOESUNG = ['Wende', 'Schluss', 'Stimme', 'Stimme 2'], NUR_BELEGT_AM_ENDE = [/kabellos|(?:ohne|kein\w*) (?:ein )?kabel/i, /\bleise|lautlos|geräuschlos|flüster/i, /\bakku/i, /batterie/i, /wlan|wi-?fi/i, /\bapps?\b/i, /\bholz/i, /\bglas\b/i, /sekunde/i, /minute/i, /\bstunden/i, /ohne strom|kein(?:en)? strom/i, /musik/i];
/** Was man zählen kann, mit den Abkürzungen aus dem Shop. */
const MASSE = Object.entries({
  liter: 'l', zentimeter: 'cm', meter: 'm', gramm: 'g', kilo: 'kg', watt: 'w', volt: 'v', grad: '°|° ?c', stunde: 'h|std', minute: 'min', sekunde: 's|sek', prozent: '%', farbe: '', stufe: '', gerät: '', mod: '', gäng: '', kläng: '', aufsätz: '', köpf: '', plätz: '', teil: '', fäch: '', jahr: ''
}).map(([stamm, kurz]) => [stamm, `(?:(?:[ -][^ .]+)?[ -]?[^ .,]*${stamm}${kurz && `| ?(?:${kurz})(?![a-zäöüß])`})`]);
/** Die davon, die etwas über das Produkt sagen und nicht nur über den Moment. Gelten auch für Einstieg und Auflösung. */
const PRODUKTMASS = ['liter', 'zentimeter', 'meter', 'gramm', 'kilo', 'watt', 'volt', 'farbe', 'stufe', 'gerät', 'mod', 'gäng', 'kläng', 'aufsätz', 'köpf', 'plätz', 'fäch'];
const WORTZAHL = { null: 0, eins: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwölf: 12, sechzehn: 16, zwanzig: 20, dreißig: 30, vierzig: 40, fünfzig: 50, hundert: 100, tausend: 1000 };
/** Hauptwörter aus den Angaben der Vorbilder: Tauchen sie beim Sprecher auf, hat das Modell abgeschrieben. */
const ABGESCHRIEBEN = [...new Set(BEISPIELE.flatMap(([, , kann]) => kann.match(/[A-ZÄÖÜ][a-zäöüß]{4,}/g)))].filter((w) => !['Danach', 'Drückst', 'Sieben', 'Dreißig', 'Lautstärke', 'Klingeln', 'Rücken', 'Zimmer'].includes(w));

/** Alles, was über das Produkt feststeht: Texte aus dem Shop und aus der App. */
const belege = (produkte) => produkte.map((p) => [p.name, p.description, ...(p.features || []), ...(p.punkte || []).flatMap((x) => [x.titel, x.text]), JSON.stringify([inhalte[p.id], mehr[p.id]])].join(' ')).join(' ');

/** Kleinigkeiten geradeziehen: Anführungszeichen, Gedankenstriche, Bildzeichen, Punkt am Ende. */
function glaette(roh) {
  let t = String(roh).replace(/\p{Extended_Pictographic}|️|\*/gu, '').replace(/\s*[–—]\s*/g, ', ').replace(/[<>|{}[\]\\]/g, ' ').replace(/\s+/g, ' ').trim();
  // Der ganze Satz in Anführungszeichen: weg damit. Mitten im Satz bleiben sie, aber deutsch und ohne Punkt dahinter
  if (/^[„"'‚“][^„"“”]*[“"'‘”][.!?…]?$/.test(t)) t = t.replace(/[„"'‚“”‘]/g, '').trim();
  t = t.replace(/\bein Komma\b/gi, 'eins Komma').replace(/[„"“”]([^„"“”]+)["“”]/g, '„$1“').replace(/([.!?…]“)[.,;:]$/, '$1');
  if (t && !/[.!?…]“?$/.test(t)) t = t.replace(/[,;:]$/, '') + '.';
  return t.replace(/^[a-zäöü]/, (c) => c.toUpperCase());
}

/** Darf dieser eine Satz stehen bleiben? alles ist, was belegt oder gewünscht ist. */
function stimmt(t, zeile, alles) {
  const sprecher = zeile.startsWith('Stimme'), ende = AUFLOESUNG.includes(zeile), steht = (muster, wahl) => new RegExp(muster, wahl).test(alles), belegt = (m) => !m.test(t) || m.test(alles);
  if (TABU.test(t) || UNPASSEND.test(t) || !NUR_BELEGT.every(belegt) || (ende && !NUR_BELEGT_AM_ENDE.every(belegt)) || (sprecher && ABGESCHRIEBEN.some((w) => t.includes(w) && !alles.includes(w)))) return false;
  // Ziffern müssen irgendwo stehen; Uhrzeiten gehören zur Geschichte
  const behauptet = ende || EINSTIEGE.includes(zeile), zahlen = behauptet ? t.replace(/\b\d{1,2}(?::\d\d)? Uhr/g, '').match(/\d+(?:[.,]\d+)?/g) || [] : [];
  if (zahlen.some((z) => !steht(`(?<![\\d.,])${z.replace(/[.,]/, '[.,]')}(?![\\d])`))) return false;
  // Auch die ausgeschriebene Zahl muss stimmen, samt dem, was sie zählt: „eins Komma sieben Liter“ sind keine sieben Liter
  return !behauptet || [...t.toLowerCase().matchAll(/(?:(?<![a-zäöüß])([a-zäöüß]+) komma )?(?<![a-zäöüß])([a-zäöüß]+) (?=([a-zäöüß]+))/g)].every(([, ganze, w, wort]) => {
    const [stamm, mass] = MASSE.find(([m]) => wort.includes(m)) || [], z = WORTZAHL[w];
    if (!mass || z === undefined || (!sprecher && !PRODUKTMASS.includes(stamm))) return true;
    return ganze ? steht(`${ganze} komma ${w}|(?<!\\d)${WORTZAHL[ganze]},${z}(?!\\d)`, 'i') : steht(`(?<!komma |[\\d.,a-zäöüß])(?:${w}|${z})${mass}`, 'i');
  });
}

/** Was von einer Zeile bleiben darf: die Sätze, die stimmen, so viele davon, wie der Film verträgt. Sonst ''. */
function pruefe(roh, zeile, { quelle, wunsch = '' }) {
  const platz = PLATZ[zeile], gut = glaette(roh).split(/(?<=[.!?…])\s+(?=[A-ZÄÖÜ0-9„])/).filter((t) => t.length > 3 && !fremdeMarke(t, quelle) && stimmt(t, zeile, `${quelle} ${wunsch}`));
  let t = '';
  for (const s of gut) { if (`${t} ${s}`.trim().length > platz) break; t = `${t} ${s}`.trim(); }
  return EINSTIEGE.includes(zeile) && t.split(' ').length > 8 ? '' : t;
}

/** Die Idee aus einer Antwort, auch halb geschrieben. '' heißt: Damit soll es gar nicht erst weiterschreiben. */
function pruefeIdee(antwort) { const t = (/^Idee:(.*)/m.exec(antwort) || ['', ''])[1].replace(/["*]/g, '').trim(); return TABU.test(t) || UNPASSEND.test(t) ? '' : t; }

/** Fertige Zeilen aus einer Antwort, die vielleicht noch geschrieben wird. */
const lies = (antwort) => Object.fromEntries([...antwort.matchAll(/^([1-4]|Idee|Lage|Problem|Versuch|Wende|Schluss|Stimme(?: 2)?): (.*)\n/gm)].map(([, n, s]) => [n, s]));

/** Welche Texte des Drehbuchs der Texthelfer in diesem Stil neu schreiben darf. */
const schreibbar = (stil, namen) => namen.filter((n) => (n === 'haken' ? !NUR_STIMME.has(stil) : WIRD[n] && !NUR_EINSTIEG.has(stil) && (!NUR_STIMME.has(stil) || n.startsWith('sagt'))));

/** Welche Zeilen er für diese Texte schreiben muss. Was der Film nicht zeigt, kostet nur Zeit. */
const noetig = (namen) => FELDER.map(([f]) => f).filter((f) => (EINSTIEGE.includes(f) ? namen.includes('haken') : namen.some((n) => WIRD[n] === f)));

/**
 * ordne(zeilen, namen, { produkte, wunsch }) → { texte: { haken: '…', lage: '…' }, einstiege: ['…'] }
 * zeilen kommen aus lies(); texte enthält nur, was die Prüfung besteht; einstiege sind alle brauchbaren zur Auswahl.
 */
function ordne(zeilen, namen, { produkte, wunsch = '' }) {
  const quelle = belege(produkte), gut = Object.fromEntries(Object.entries(zeilen).map(([k, v]) => [k, pruefe(v, k, { quelle, wunsch })]));
  const einstiege = namen.includes('haken') ? [...new Set(EINSTIEGE.map((n) => gut[n]).filter(Boolean))] : [], texte = {};
  for (const n of namen) { const t = n === 'haken' ? einstiege[0] : gut[WIRD[n]]; if (t) texte[n] = t; }
  return { texte, einstiege };
}

module.exports = { MARKE, FELDER, form, anfang, geschichte, SYSTEM, VORSPANN, ZUTATEN, WIRD, TABU, frage, lies, pruefe, pruefeIdee, ordne, schreibbar, noetig, belege };
