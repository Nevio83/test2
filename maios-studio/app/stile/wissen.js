// Wissensvideo: eine wahre Geschichte zum Produkt, gesprochen und mitgeschrieben. Jede Geschichte steht auf mindestens zwei Quellen.
// Zuerst kommt die eigene Geschichte des Produkts, danach verwandte und die rund um Paket und Einkauf (unten, BEI_ALLEN).
//
// Ein Satz: [Text, Bild, Bild …]. „/“ im Text wechselt zum nächsten Bild, {1888|achtzehnhundert…} zeigt das eine und spricht das andere.
// Bilder: F Produkt · J Jahr · Z Zahl · P Kopf · W Wort wird zu Wort · X Wort wird durchgestrichen · V zwei Dinge nebeneinander · S Zeichen · E eigene Zeichnung (leinwand/bilder.js, bilder-einkauf.js)
// zu: der Satz, der von der Geschichte zum Produkt führt. Ohne ihn passt eine Geschichte nur zu dem Produkt, dem sie in ZU gehört.

const { PROFIL, schlagVon, ende, freisteller, lieferzeit } = require('./hilfen.js');
const { umrisse } = require('./zeichen.js');
const { farbwelt } = require('./farben.js');
const { beitrag } = require('./beitrag.js');
const { TEMPO } = require('./neue/geruest.js');

const F = ['F'], E = (n, ...a) => ['E', n, ...a], S = (z, wort) => ['S', z, wort], J = (jahr, wort) => ['J', jahr, wort], Z = (zahl, einheit, wort) => ['Z', zahl, einheit, wort], P = (wer, name, wort) => ['P', wer, name, wort], X = (wort) => ['X', wort], W = (a, b, wort) => ['W', a, b, wort], V = (a, b, mitte) => ['V', a, b, mitte];

const THEMEN = {
  dampf: { quellen: ['University of Illinois, Physics Van', 'chemie.de, Wasserdampf'], s: [
    ['Ein Glas Wasser füllt zwei Badewannen.', E('wannen')],
    ['Unmöglich? Nicht, wenn es kocht.', E('topf')],
    ['Bei {100|hundert} Grad reißen sich die Wasserteilchen voneinander los / und schwirren als Dampf davon.', E('teilchen', 0), E('teilchen', 1)],
    ['Und der braucht rund {1.700-mal|siebzehnhundertmal} so viel Platz wie vorher.', Z(1700, 'mal', 'so viel Platz')],
    ['Dieser Druck hat früher ganze Lokomotiven angetrieben.', E('lok')]
  ], zu: { 92: 'Wie heiß es gerade ist, zeigt dieser hier vorne an.', 108: 'Diese Lok hier kommt ganz ohne Dampf aus.' } },
  zahnbuerste: { quellen: ['TIME', 'Wikipedia, Electric toothbrush'], s: [
    ['Für wen wurde die elektrische Zahnbürste erfunden?', F],
    ['Nicht für Bequeme.', X('Bequeme')],
    ['{1954|Neunzehnhundertvierundfünfzig} baute Doktor Woog in der Schweiz die erste.', P('woog', 'Philippe-Guy Woog', 'Schweiz, 1954')],
    ['Sie hieß Broxodent / und hing mit Kabel an der Steckdose.', E('broxodent', 0), E('broxodent', 1)],
    ['Gedacht war sie für Menschen, die ihre Hände schlecht bewegen können, / und für alle mit Zahnspange.', S('hand-index-thumb', 'für schwache Hände'), E('spange')]
  ], zu: { 90: 'Heute stecken Timer und zwei Modi mit drin.' } },
  nylon: { quellen: ['Smithsonian Magazine', 'Royal Society of Chemistry'], s: [
    ['Was war das erste Produkt aus Nylon?', S('question-lg', 'Nylon')],
    ['Fast alle sagen: Strümpfe.', E('strumpf')],
    ['Es war aber eine Zahnbürste.', E('buerste')],
    ['Vorher steckten in Bürsten nämlich Borsten vom Schwein.', E('schwein')],
    ['{1938|Neunzehnhundertachtunddreißig} kamen die ersten aus Nylon, / und erst danach die Strümpfe.', J(1938, 'die erste Nylonbürste'), V(['buerste', 'zuerst'], ['strumpf', 'danach'], '1.')]
  ], zu: { 57: 'Und heute? Stoppt die Bürste sogar die Zeit.', 84: 'Und wo keine Borste hinkommt? Kommt Wasser hin.', 90: 'Auch diese hier putzt mit Borsten aus Nylon.' } },
  titanic: { quellen: ['ESPN', 'All That’s Interesting'], s: [
    ['Auf der Titanic gab es ein Kamel.', E('schiff')],
    ['Kein echtes. / Es war ein Sattel mit Motor.', X('echt'), E('kamel')],
    ['Er schaukelte wie ein Kamel und stand im Fitnessraum, / neben Ruderbank, Fahrrädern und einem elektrischen Pferd.', E('kamel'), E('gym')],
    ['Schon {1912|neunzehnhundertzwölf} wollte man auf Reisen also fit bleiben.', J(1912, 'der Fitnessraum fährt mit')],
    ['Nur eben mit einem Motor im Sattel.', E('kamel')]
  ], zu: { 58: 'Heute passt die Technik in die Sporttasche.', 106: 'Heute passt der Fitnessraum in eine Tasche.' } },
  barbier: { quellen: ['history.com', 'McGill University'], s: [
    ['Warum ist die Stange vorm Friseur rot und weiß?', E('stange', 0)],
    ['Weil Friseure früher viel mehr machten als Haare.', S('scissors', 'und noch mehr')],
    ['Sie zogen Zähne, / richteten Knochen / und ließen Leute zur Ader.', S('zahn', 'Zähne ziehen'), E('knochen'), E('ader')],
    ['Rot steht für das Blut, / Weiß für die Verbände.', E('stange', 1), E('stange', 2)],
    ['So erklären es jedenfalls viele Historiker.', S('journal-text', 'sagen Historiker')],
    ['Heute geht es zum Glück nur noch um den Bart.', E('stange', 0)]
  ] },
  blauzahn: { quellen: ['bluetooth.com', 'Snopes'], s: [
    ['Bluetooth ist nach einem Wikinger benannt.', P('harald', 'Harald Blauzahn', 'König der Dänen')],
    ['König Harald lebte vor über tausend Jahren / und vereinte Dänemark und Norwegen.', J(958, 'nach Christus'), E('reiche')],
    ['{1996|Neunzehnhundertsechsundneunzig} wollten Firmen auch zwei Welten verbinden: Handy und Computer.', V(['bi-phone', 'Handy'], ['bi-laptop', 'Computer'], '+')],
    ['Der Name war nur ein Platzhalter. / Er ist geblieben.', X('Platzhalter'), W('Blauzahn', 'Bluetooth')],
    ['Und das Zeichen? / Es besteht aus zwei Runen, seinen Anfangsbuchstaben.', E('runen', 0), E('runen', 1)]
  ] },
  mikrofon: { quellen: ['Lemelson-MIT', 'American Physical Society'], s: [
    ['Teflon kann zuhören.', E('pfanne')],
    ['Früher brauchte ein gutes Mikrofon eine große Batterie.', E('altmikro')],
    ['{1962|Neunzehnhundertzweiundsechzig} fanden Gerhard Sessler aus Deutschland und James West aus Amerika etwas Besseres:', P('sessler', 'Gerhard Sessler', 'und James West, 1962')],
    ['eine hauchdünne Folie aus Teflon, elektrisch aufgeladen. / Sie behält ihre Ladung jahrelang.', E('folie', 0), E('folie', 1)],
    ['Rund neun von zehn Mikrofonen arbeiten heute nach diesem Prinzip.', E('neun')]
  ] },
  dunlop: { quellen: ['Deutsches Patent- und Markenamt', 'Lemelson-MIT'], s: [
    ['Der Luftreifen wurde für ein Dreirad erfunden.', E('dreirad', 0)],
    ['{1888|Achtzehnhundertachtundachtzig} holperte der Sohn von John Dunlop / auf harten Rädern übers Pflaster.', P('dunlop', 'John Dunlop', 'Tierarzt, 1888'), E('dreirad', 1)],
    ['Also legte der Vater einen Gummischlauch um die Räder, / wickelte Stoff darum und füllte ihn mit Luft.', E('rad', 0), E('rad', 1)],
    ['Ein Jahr später gewann ein Radfahrer damit ein Rennen.', E('rennen')],
    ['Seitdem rollt fast alles auf Luft. / Solange welche drin ist.', S('car-front', 'auf Luft'), E('rad', 2)]
  ] },
  usb: { quellen: ['NPR', 'PC Gamer'], s: [
    ['Warum passt USB nie beim ersten Mal?', E('usb', 0)],
    ['Das war kein Versehen. / Es war Absicht.', X('Versehen'), E('usb', 1)],
    ['Ein Stecker, der immer passt, hätte doppelt so viele Drähte gebraucht / und ungefähr das Doppelte gekostet.', E('draehte'), Z(2, 'mal', 'so teuer')],
    ['Ajay Bhatt und sein Team bei Intel wollten es aber billig halten.', P('bhatt', 'Ajay Bhatt', 'Erfinder von USB')],
    ['Heute gibt er zu: Ein bisschen leichter hätte es sein dürfen.', E('usb', 0)],
    ['Erst USB-C passt von beiden Seiten.', E('usbc')]
  ], zu: { 61: 'Dieser Stecker hier muss nur ein einziges Mal passen.', 62: 'Hier steckst du am Handy gar nichts mehr ein.', 65: 'Hier steckst du am Handy gar nichts mehr ein.', 96: 'Ein Kabel mit USB-C liegt hier gleich dabei.', 97: 'Hier brauchst du nicht mal ein Kabel.' } },
  faraday: { quellen: ['Lernhelfer Physik', 'futurezone.at'], s: [
    ['Kabelloses Laden ist fast {200|zweihundert} Jahre alt.', Z(200, 'Jahre', 'fast')],
    ['Zumindest der Trick dahinter.', S('magic', 'der Trick')],
    ['{1831|Achtzehnhunderteinunddreißig} legte Michael Faraday zwei Drahtspulen nebeneinander.', P('faraday', 'Michael Faraday', 'London, 1831')],
    ['Schaltete er in der einen den Strom ein, / zuckte es in der anderen. Ohne jede Verbindung.', E('spulen', 0), E('spulen', 1)],
    ['Heute liegt die eine Spule im Ladegerät / und die andere in deinem Handy.', E('laden', 0), E('laden', 1)]
  ], zu: { 62: 'So lädt auch dieser Halter im Auto.', 65: 'Genau so lädt auch dieses Pad.' } },
  volta: { quellen: ['IEEE Spectrum', 'Lernhelfer Chemie'], s: [
    ['Die Batterie verdanken wir einem Frosch.', E('frosch', 0)],
    ['Um {1780|siebzehnhundertachtzig} sah Luigi Galvani, / wie ein Froschschenkel an zwei Metallen zuckte.', P('galvani', 'Luigi Galvani', 'Bologna, um 1780'), E('frosch', 1)],
    ['Er glaubte, der Strom steckt im Tier. / Alessandro Volta glaubte das nicht.', X('Strom im Tier'), P('volta', 'Alessandro Volta', 'Italien, 1800')],
    ['Er stapelte Kupfer, Zink und nasse Pappe, immer abwechselnd.', E('saeule', 0)],
    ['Und es floss Strom, ganz ohne Frosch.', E('saeule', 1)],
    ['Von ihm hat das Volt seinen Namen.', W('Volta', 'Volt')]
  ], zu: { 58: 'Und heute? Läuft auch das hier ohne Kabel.', 60: 'Und heute? Läuft auch das hier ohne Kabel.', 63: 'Und heute? Läuft auch das hier ohne Kabel.', 68: 'Und heute laden hier bis zu sieben Geräte an einer Steckdose.', 78: 'Und heute? Läuft auch das hier ohne Kabel.', 84: 'Und heute? Läuft auch das hier ohne Kabel.', 93: 'Und heute? Läuft auch das hier ohne Kabel.', 98: 'Und heute? Läuft auch das hier ohne Kabel.', 99: 'Und heute? Läuft auch das hier ohne Kabel.', 110: 'Und heute? Läuft auch das hier ohne Kabel.', 113: 'Und heute? Läuft auch das hier ohne Kabel.' } },
  mikrowelle: { quellen: ['Parkes-Observatorium, arXiv 1504.02165', 'National Geographic'], s: [
    ['Jahrelang rätselten Forscher über Signale aus dem All.', E('teleskop', 0)],
    ['Komisch war nur: / Sie kamen am liebsten zur Mittagszeit.', S('question-lg', 'Signal'), E('mittag')],
    ['{2015|Zweitausendfünfzehn} war klar, wer da funkte: / die Mikrowelle in der Küche.', J(2015, 'Rätsel gelöst'), E('mikrowelle', 0)],
    ['Wer die Tür zu früh aufriss, / funkte dem Teleskop dazwischen.', E('mikrowelle', 1), E('teleskop', 1)],
    ['Mikrowellen arbeiten nämlich fast auf derselben Frequenz wie viele WLAN-Netze.', Z('2,4', 'GHz', 'Mikrowelle und WLAN')]
  ], zu: { 69: 'Kein Wunder, dass der Empfang mal schwächelt.' } },
  maus: { quellen: ['Computer History Museum', 'SRI International'], s: [
    ['Die erste Computermaus war aus Holz.', E('maus', 0)],
    ['Anfang der sechziger Jahre baute Bill English sie, / nach einer Idee von Douglas Engelbart.', E('maus', 0), P('engelbart', 'Douglas Engelbart', 'Kalifornien, 1960er')],
    ['Unten drehten sich zwei Metallräder, / oben saß ein einziger Knopf.', E('maus', 1), E('maus', 2)],
    ['Und warum Maus? / Weil sie mit dem Kabel aussah wie eine Maus mit Schwanz.', S('question-lg', 'Maus?'), E('maus', 3)],
    ['Wer den Namen erfunden hat, weiß bis heute keiner.', S('person', 'unbekannt')]
  ], zu: { 71: 'Auf dem Schreibtisch hat sich seitdem viel getan.', 118: 'Auf dem Schreibtisch hat sich seitdem viel getan.' } },
  kartoffel: { quellen: ['Deutsches Historisches Museum', 'Planet Wissen'], s: [
    ['Nicht mal die Hunde wollten Kartoffeln.', E('hund')],
    ['{1746|Siebzehnhundertsechsundvierzig} ließ Friedrich der Zweite in Preußen Knollen verteilen, / und keiner wusste, was man damit macht.', P('friedrich', 'Friedrich II.', 'König von Preußen'), E('knollen')],
    ['Die Leute warfen sie den Hunden hin. / Die ließen sie liegen.', E('hund'), E('hund')],
    ['{1756|Siebzehnhundertsechsundfünfzig} kam noch ein Kartoffelbefehl: / anbauen, und zwar alle.', E('befehl'), E('acker')],
    ['Heute streiten wir höchstens noch, ob Pommes oder Bratkartoffeln.', V(['pommes', 'Pommes'], ['kartoffel', 'Bratkartoffeln'], 'oder')]
  ], zu: { 85: 'Das Öl für die Bratkartoffeln kommt hier raus.' } },
  urkilo: { quellen: ['National Geographic', 'Forschung & Lehre'], s: [
    ['Das Kilo ist leichter geworden.', E('urkilo', 0)],
    ['Bis {2019|zweitausendneunzehn} war ein Kilo genau so schwer / wie ein Stück Metall in einem Tresor bei Paris.', J(2019, 'bis dahin'), E('urkilo', 1)],
    ['Es lag unter drei Glasglocken. / Trotzdem fehlten ihm im Vergleich zu seinen Kopien {50|fünfzig} Mikrogramm.', E('urkilo', 1), Z(50, 'µg', 'weniger als die Kopien')],
    ['Das ist ungefähr so viel, wie ein Salzkorn wiegt.', E('salz')],
    ['Seitdem hängt das Kilo an einer Naturkonstante. / Und die nimmt nicht ab.', S('infinity', 'ändert sich nie'), E('urkilo', 0)]
  ], zu: { 59: 'Auf dieser Waage merkst du davon nichts.', 77: 'Deine Küchenwaage merkt davon nichts.' } },
  koerperfett: { quellen: ['AOK Magazin', 'Withings'], s: [
    ['Diese Waage schickt Strom durch dich.', F],
    ['So wenig, dass du ihn kaum spürst.', S('lightning-charge', 'ganz schwach')],
    ['In Muskeln steckt viel Wasser, da fließt er leicht durch. / In Fett steckt wenig, das bremst ihn aus.', E('koerper', 0), E('koerper', 1)],
    ['Aus diesem Widerstand rechnet die Waage, / was in dir steckt.', E('koerper', 2), S('clipboard-data', 'ausgerechnet')],
    ['Tipp: Immer zur gleichen Zeit messen, denn auch Essen und Sport ändern den Wert.', S('clock', 'gleiche Uhrzeit')],
    ['Nur mit Herzschrittmacher bitte nicht benutzen.', S('activity', 'nicht mit Schrittmacher')]
  ] },
  taschenlampe: { quellen: ['Cooper Hewitt Museum', 'sciencing.com'], s: [
    ['Die erste Taschenlampe ging ständig aus.', E('lampe', 0)],
    ['{1899|Achtzehnhundertneunundneunzig} bekam sie in Amerika ihr Patent.', J(1899, 'Patent in den USA')],
    ['Die Batterien waren so schwach, / dass nur kurze Lichtblitze herauskamen.', S('battery', 'fast leer'), E('lampe', 1)],
    ['Deshalb heißt die Taschenlampe auf Englisch bis heute {flashlight|Fläschleit}, / also Blitzlicht.', W('flash', 'flashlight'), E('lampe', 1)],
    ['Zu den Ersten, die eine hatten, gehörte die Polizei von New York.', P('polizist', 'Polizei von New York', 'die ersten Nutzer')]
  ], zu: { 78: 'Zum Glück ist das lange her.', 113: 'Zum Glück ist das lange her.' } },
  blauled: { quellen: ['nobelprize.org', 'Physics Today'], s: [
    ['Für dieses Licht gab es einen Nobelpreis.', F],
    ['Rote und grüne LEDs waren längst erfunden. / Nur Blau fehlte.', E('leds', 0), E('leds', 1)],
    ['Und ohne Blau kein Weiß, / denn weißes Licht braucht alle drei Farben.', E('mischung', 0), E('mischung', 1)],
    ['Drei Jahrzehnte lang bissen sich Labore daran die Zähne aus.', Z(30, 'Jahre', 'ohne blaues Licht')],
    ['Drei Forscher aus Japan gaben nicht auf / und bekamen {2014|zweitausendvierzehn} den Nobelpreis.', E('forscher'), E('medaille')]
  ], zu: { 78: 'Auch hier drin steckt eine LED.', 83: 'Und heute? Wechselt diese Lampe durch sechzehn Farben.', 95: 'Hier leuchten gleich zweiundsiebzig LEDs.', 113: 'Auch hier drin steckt eine LED.', 114: 'Hier leuchten heute Rot, Grün, Blau und Weiß.' } },
  franklin: { quellen: ['US-Nationalarchiv, Franklins Brief von 1773', 'Physics Today'], s: [
    ['Kann ein Teelöffel Öl einen Teich glätten?', E('teich', 0)],
    ['Probiert hat das Benjamin Franklin, / an einem windigen Tag in London.', P('franklin', 'Benjamin Franklin', 'London, um 1770'), S('wind', 'windig')],
    ['Er goss das Öl aufs Wasser, und die Wellen verschwanden, / auf rund {2.000|zweitausend} Quadratmetern.', E('teich', 1), Z(2000, 'm²', 'aus einem Teelöffel')],
    ['Glatt wie ein Spiegel, schrieb er.', E('teich', 2)],
    ['Öl breitet sich nämlich hauchdünn aus, / und der Wind rutscht einfach darüber.', E('film', 0), E('film', 1)]
  ], zu: { 85: 'Auch in der Pfanne reicht ein dünner Film.' } },
  goethe: { quellen: ['Pharmazeutische Zeitung', 'Max-Planck-Gesellschaft'], s: [
    ['Goethe hat geholfen, das Koffein zu finden.', P('goethe', 'Johann W. v. Goethe', 'Dichter und Kaffeetrinker')],
    ['{1819|Achtzehnhundertneunzehn} zeigte ihm der junge Chemiker Friedlieb Runge, / wie ein Pflanzensaft die Pupille einer Katze weitet.', P('runge', 'Friedlieb Runge', 'Chemiker, 1819'), E('katze')],
    ['Goethe war begeistert / und schenkte ihm eine Schachtel Kaffeebohnen. Zum Untersuchen.', E('katze'), E('bohnen')],
    ['Kurz darauf hatte Runge den Stoff gefunden, / der uns wach hält.', E('kolben'), W('Kaffee', 'Koffein')]
  ], zu: { 86: 'Und den Kaffee dazu gibt es heute überall.', 92: 'Das heiße Wasser für den Kaffee macht der hier.' } },
  krebs: { quellen: ['Science News', 'Wikipedia, Alpheidae'], s: [
    ['Dieser Krebs schießt mit Blasen.', E('krebs', 0)],
    ['Der Pistolenkrebs schnappt so schnell zu, / dass im Wasser eine Blase entsteht.', E('krebs', 0), E('krebs', 1)],
    ['Sie fällt sofort zusammen, / und darin wird es für einen Moment mehrere tausend Grad heiß.', E('blase', 0), E('blase', 1)],
    ['Dazu kommt ein lauter Knall.', S('volume', 'Knall')],
    ['Im Ultraschallbad passiert etwas Ähnliches, nur winzig klein: / Lauter Bläschen platzen am Schmutz.', E('bad', 0), E('bad', 1)]
  ] },
  kessel: { quellen: ['The Naked Scientists', 'Physics Forums'], s: [
    ['Warum wird der Wasserkocher leise, kurz bevor er kocht?', F],
    ['Unten am Boden entstehen zuerst kleine Dampfblasen.', E('kessel', 0)],
    ['Sie steigen ins kältere Wasser / und fallen dort knackend zusammen. Das ist das Rauschen.', E('kessel', 0), E('kessel', 1)],
    ['Ist das ganze Wasser heiß, schaffen es die Blasen bis nach oben, / und es wird ruhiger.', E('kessel', 2), S('soundwave', 'leiser')],
    ['Wer hinhört, weiß also, wann es so weit ist.', E('kessel', 2)]
  ], zu: { 92: 'Oder du schaust einfach vorne drauf.' } },
  wasserstrahl: { quellen: ['Produktion', 'Fraunhofer IPK'], s: [
    ['Wasser schneidet Stahl.', E('strahl', 0)],
    ['In Fabriken schießt es mit über {4.000|viertausend} Bar durch eine winzige Düse.', Z(4000, 'bar', 'Wasserdruck')],
    ['Zum Vergleich: / Im Autoreifen sind es gut zwei.', S('question-lg', 'viel?'), V(['reifen', '2 bar'], ['duese', '4.000 bar'], '<')],
    ['Für Metall kommt noch feiner Sand dazu. / Dann geht der Strahl durch zentimeterdicken Stahl.', E('strahl', 1), E('strahl', 2)],
    ['Für die Terrasse reicht zum Glück viel weniger.', S('house', 'viel weniger')]
  ] },
  leeuwenhoek: { quellen: ['Smithsonian Ocean', 'Wikipedia, Antonie van Leeuwenhoek'], s: [
    ['Ein Tuchhändler hat die Bakterien entdeckt.', P('leeuwenhoek', 'A. van Leeuwenhoek', 'Tuchhändler aus Delft')],
    ['Antoni van Leeuwenhoek wollte eigentlich nur / die Fäden in seinem Stoff besser sehen.', P('leeuwenhoek', 'A. van Leeuwenhoek', 'Tuchhändler aus Delft'), E('stoff')],
    ['Also schliff er sich eigene Linsen, / die stärkste vergrößerte rund {270-fach|zweihundertsiebzigfach}.', E('linse'), Z(270, 'fach', 'vergrößert')],
    ['Damit schaute er in Regenwasser, / und es wimmelte von winzigen Tierchen.', E('regen', 0), E('regen', 1)],
    ['Sogar auf seinen eigenen Zähnen fand er welche.', S('zahn', 'auch hier')]
  ], zu: { 95: 'Für Fäden und Splitter reicht viel weniger.' } },
  booth: { quellen: ['Smithsonian Magazine', 'Wikipedia, Hubert Cecil Booth'], s: [
    ['Der erste Staubsauger kam mit dem Pferd.', E('wagen', 0)],
    ['{1901|Neunzehnhunderteins} baute der Engländer Hubert Booth eine Saugmaschine, / so groß wie eine Kutsche.', P('booth', 'Hubert Booth', 'London, 1901'), E('wagen', 0)],
    ['Sie parkte vor dem Haus, / und die Schläuche gingen durchs Fenster hinein.', E('wagen', 1), E('wagen', 1)],
    ['Auf die Idee kam er im Restaurant: / Er legte ein Taschentuch auf den Stuhl und saugte mit dem Mund.', S('cup-hot', 'im Restaurant'), E('tuch', 0)],
    ['Danach hing der Dreck im Tuch.', E('tuch', 1)]
  ], zu: { 101: 'Das Pferd kann heute im Stall bleiben.' } },
  magdeburg: { quellen: ['Deutsches Zentrum für Luft- und Raumfahrt', 'Wikipedia, Magdeburg hemispheres'], s: [
    ['{16|Sechzehn} Pferde zogen, und nichts passierte.', E('pferde')],
    ['Otto von Guericke hatte zwei halbe Kugeln aus Kupfer aufeinandergesetzt / und die Luft herausgepumpt.', P('guericke', 'Otto von Guericke', 'Magdeburg, um 1655'), E('kugel', 0)],
    ['Geklebt war da nichts. / Allein die Luft von außen drückte sie zusammen.', X('Kleber'), E('kugel', 1)],
    ['Erst als er Luft hineinließ, / gingen sie auseinander.', E('kugel', 0), E('kugel', 2)]
  ], zu: { 63: 'Luft hat also Kraft. Im Reifen auch.', 100: 'Mit demselben Trick hält sich dieser Roboter an der Scheibe.' } },
  scheibe: { quellen: ['daswetter.com', 'donnerwetter.de'], s: [
    ['Warum friert die Scheibe bei plus drei Grad?', E('auto', 0)],
    ['Die Wetter-App nennt die Luft in zwei Metern Höhe. / Deine Scheibe ist kälter.', S('phone', '+3 °C'), E('auto', 0)],
    ['Sie strahlt ihre Wärme nachts in den Himmel ab, / bis das Glas unter null Grad fällt.', E('auto', 1), E('auto', 1)],
    ['Dann wird aus der feuchten Luft Eis.', E('eis')],
    ['Am schlimmsten ist es bei klarem Himmel und wenig Wind.', S('moon-stars', 'klare Nacht')]
  ], zu: { 105: 'Also: Scheibe zudecken, bevor du schlafen gehst.' } },
  uhrzeiger: { quellen: ['Tagesspiegel', 'web.de Wissen'], s: [
    ['Warum dreht sich die Uhr rechts herum?', E('uhr', 0)],
    ['Vermutlich, weil wir auf der Nordhalbkugel leben.', E('globus', 0)],
    ['Hier wandert der Schatten einer Sonnenuhr rechts herum, / und die ersten Uhrmacher haben sich daran gehalten.', E('sonnenuhr', 0), E('uhr', 0)],
    ['Südlich vom Äquator läuft der Schatten andersherum.', E('globus', 1)],
    ['Wäre die Uhr dort erfunden worden, / liefen heute wohl alle Zeiger links herum.', E('sonnenuhr', 1), E('uhr', 1)]
  ], zu: { 107: 'Diese hier baust du dir selbst.' } },
  adler: { quellen: ['Deutsches Historisches Museum', 'Wikipedia, Bavarian Ludwig Railway'], s: [
    ['Deutschlands erste Eisenbahn fuhr meistens mit Pferden.', E('pferdebahn')],
    ['{1835|Achtzehnhundertfünfunddreißig} startete der Adler / zwischen Nürnberg und Fürth.', J(1835, 'die erste Fahrt'), E('lok')],
    ['Er fuhr am Anfang aber nur zweimal am Tag. / Alle anderen Züge zogen Pferde.', Z(2, 'mal', 'am Tag mit Dampf'), E('pferdebahn')],
    ['Der Grund: / Die Kohle musste teuer aus Sachsen geholt werden.', S('credit-card', 'teuer'), E('kohle')],
    ['Erst {1863|achtzehnhundertdreiundsechzig} hatten die Pferde endgültig frei.', J(1863, 'Feierabend')]
  ], zu: { 56: 'Für diesen Dampf hier reicht eine Steckdose.', 108: 'Diese Lok hier braucht weder Kohle noch Hafer.' } },
  mond: { quellen: ['Digital Trends', 'Smithsonian Air and Space Museum'], s: [
    ['Den Akkubohrer hat nicht die NASA erfunden.', X('NASA')],
    ['Das erzählen zwar viele, / aber den ersten gab es schon {1961|neunzehnhunderteinundsechzig}.', S('megaphone', 'sagt man'), J(1961, 'der erste Akkubohrer')],
    ['Erst danach fragte die NASA beim Hersteller an. / Auf dem Mond gibt es schließlich keine Steckdose.', E('mond', 0), E('mond', 0)],
    ['Der Mondbohrer kam rund drei Meter tief in den Boden / und flog bei drei Apollo-Missionen mit.', Z(3, 'Meter', 'tief in den Mond'), E('mond', 1)]
  ], zu: { 110: 'Für dein Regal reicht eine Nummer kleiner.', 119: 'Und deine Bohrmaschine? Kann heute sogar schrubben.' } },
  wachs: { quellen: ['Utopia', 't-online'], s: [
    ['Was haben Gummibärchen und Autos gemeinsam?', V(['baer', 'Gummibärchen'], ['auto', 'Auto'], '=')],
    ['Den Glanz. / Oft kommt er von derselben Palme.', S('stars', 'der Glanz'), E('palme')],
    ['Auf den Blättern der Carnaubapalme in Brasilien sitzt ein Wachs, / und es ist härter als jedes andere aus der Natur.', E('blatt'), S('gem', 'das härteste')],
    ['Auf dem Gummibärchen sorgt es dafür, dass nichts klebt.', E('baer')],
    ['Und in der Autopflege steckt es in vielen Polituren.', E('lack')]
  ], zu: { 115: 'Und dieses Wachs hier nimmt gleich die Haare mit.' } },
  frisbee: { quellen: ['New England Historical Society', 'Wikipedia, Frisbie Pie Company'], s: [
    ['Die erste Frisbee war eine Kuchenform.', E('form', 0)],
    ['Die Bäckerei Frisbie in Amerika verkaufte ihre Kuchen in Formen aus Blech.', E('form', 0)],
    ['War der Kuchen aufgegessen, flog die Form. / Erst bei den Arbeitern, dann bei den Studenten.', E('form', 1), E('form', 2)],
    ['Ende der fünfziger Jahre gab eine Spielzeugfirma ihrer Plastikscheibe diesen Namen, / nur anders geschrieben.', E('form', 2), W('Frisbie', 'Frisbee')]
  ], zu: { 112: 'Und heute? Fliegen die Scheiben für die Katze.' } },
  discokugel: { quellen: ['Mental Floss', 'US-Patent 1.214.863 (1917)'], s: [
    ['Die Discokugel ist älter als die Disco.', E('disco', 0)],
    ['Viel älter: / Das Patent stammt von {1917|neunzehnhundertsiebzehn}.', E('disco', 0), J(1917, 'das Patent')],
    ['Louis Woeste setzte über {1.200|zwölfhundert} kleine Spiegel auf eine Kugel.', Z(1200, 'Spiegel', 'auf einer Kugel')],
    ['Sie hing in Tanzsälen und auf Rollschuhbahnen, / lange bevor jemand Disco sagte.', E('disco', 1), E('disco', 1)]
  ], zu: { 83: 'Und hier laufen Wellen über Wand und Decke.', 114: 'Bunte Funken im Raum gehen heute einfacher.' } },
  haare: { quellen: ['BBC Science Focus', 'Popular Science'], s: [
    ['Warum werden Beinhaare nicht so lang wie Kopfhaare?', E('haar', 0)],
    ['Sie haben einfach weniger Zeit.', S('hourglass-split', 'weniger Zeit')],
    ['Ein Haar auf dem Kopf wächst zwei bis sieben Jahre lang.', E('haar', 1)],
    ['Am Bein ist schon nach ein paar Monaten Schluss.', E('haar', 2)],
    ['Dann fällt es aus, / und darunter beginnt ein neues.', E('haar', 3), E('haar', 3)]
  ], zu: { 60: 'Und der Bart? Dem hilft ab und zu das hier.', 81: 'Und die auf dem Kopf? Wollen ab und zu trocken werden.', 98: 'Und der Bart? Dem hilft ab und zu das hier.', 99: 'Und wer die Beine glatt mag, nimmt das hier.' } },
  pfeffer: { quellen: ['World History Encyclopedia', 'Wikipedia, Alaric I'], s: [
    ['Rom hat sich mit Pfeffer freigekauft.', E('pfeffer')],
    ['Im Jahr {408|vierhundertacht} standen die Goten vor der Stadt.', P('alarich', 'König Alarich', 'vor Rom, Jahr 408')],
    ['Sie wollten Gold, / Silber, / Seide / und {3.000|dreitausend} Pfund Pfeffer.', E('gold', 0), E('gold', 1), E('gold', 2), Z(3000, 'Pfund', 'Pfeffer')],
    ['Er kam per Schiff aus Indien und war entsprechend teuer.', E('segel')],
    ['Bei dir steht er wahrscheinlich ganz hinten im Schrank.', E('schrank')]
  ], zu: { 76: 'Das Gemüse dazu schneidest du hiermit.', 77: 'Dreitausend Pfund schafft diese Waage nicht. Zehn Kilo schon.', 85: 'Das Öl steht ab jetzt jedenfalls ganz vorne.' } },
  vorhang: { quellen: ['wissenschaft.de', 'National Association of Science Writers'], s: [
    ['Warum klebt der Duschvorhang immer am Bein?', E('dusche', 0)],
    ['Dafür ließ ein Forscher seinen Computer zwei Wochen lang rechnen.', S('laptop', 'zwei Wochen')],
    ['Ergebnis: Der Wasserstrahl erzeugt einen Luftwirbel, / wie ein kleiner Sturm in der Dusche.', E('dusche', 1), E('dusche', 1)],
    ['In seiner Mitte ist der Druck niedriger, / und das zieht den Vorhang nach innen.', E('dusche', 1), E('dusche', 2)],
    ['{2001|Zweitausendeins} bekam er dafür den {Ig-Nobelpreis|Igg-Nobelpreis}, den Spaß-Nobelpreis.', J(2001, 'Ig-Nobelpreis')]
  ], zu: { 117: 'Den Vorhang hält das nicht auf. Aber die Ecke kannst du aufräumen.' } },
  zuckerwatte: { quellen: ['Smithsonian Magazine', 'Wikipedia, Cotton candy'], s: [
    ['Die Zuckerwatte hat ein Zahnarzt erfunden.', P('morrison', 'William Morrison', 'Zahnarzt aus Nashville')],
    ['Kein Witz: / {1897|Achtzehnhundertsiebenundneunzig} baute William Morrison mit einem Zuckerbäcker die Maschine dazu.', X('Witz'), E('watte', 0)],
    ['Heißer Zucker schießt durch feine Löcher / und wird zu Fäden.', E('watte', 0), E('watte', 1)],
    ['Auf der Weltausstellung {1904|neunzehnhundertvier} verkauften sie über {65.000|fünfundsechzigtausend} Schachteln.', Z(65000, 'Schachteln', 'Weltausstellung 1904')],
    ['Damals hieß sie noch Feenseide.', W('Feenseide', 'Zuckerwatte')]
  ], zu: { 77: 'Den Zucker dafür wiegt diese hier aufs Gramm genau.' } },
  schwitzen: { quellen: ['Lernhelfer Physik', 'Baunetz Wissen'], s: [
    ['Warum kühlt Schwitzen, obwohl Schweiß warm ist?', E('stirn', 0)],
    ['Nicht der Tropfen kühlt, / sondern sein Verschwinden.', X('der Tropfen'), E('stirn', 1)],
    ['Wenn Wasser verdunstet, braucht es Energie, / und die holt es sich als Wärme von deiner Haut.', E('haut', 0), E('haut', 1)],
    ['Mit Wind geht das schneller. / Deshalb pustest du auch auf heiße Suppe.', S('wind', 'schneller'), S('cup-hot', 'pusten')]
  ], zu: { 80: 'Feiner Nebel und Luftzug nutzen genau das.' } },
  foen: { quellen: ['ZDFheute', 'expertentesten.de'], s: [
    ['Fön ist eigentlich ein Markenname.', W('Fön', 'Fön®')],
    ['{1908|Neunzehnhundertacht} ließ ihn die Firma Sanitas schützen, / benannt nach dem warmen Wind in den Alpen.', J(1908, 'die Marke'), E('alpen')],
    ['Der Wind heißt Föhn, mit h. / Ein Wetter kann man aber nicht schützen, also flog der Buchstabe raus.', E('alpen'), W('Föhn', 'Fön')],
    ['Die ersten Haartrockner wogen knapp zwei Kilo / und wurden bis zu {90|neunzig} Grad heiß.', Z(2, 'Kilo', 'in einer Hand'), E('altfoen')]
  ] },
  munddusche: { quellen: ['RDH Magazine', 'Wikipedia, Oral irrigator'], s: [
    ['{145|Hundertfünfundvierzig} Versuche gingen schief.', Z(145, 'Versuche', 'und keiner lief')],
    ['Ein Zahnarzt aus Colorado wollte mit Wasser zwischen den Zähnen putzen.', P('moyer', 'Gerald Moyer', 'Zahnarzt, Colorado')],
    ['Er fragte einen Patienten um Hilfe, / einen Ingenieur für Wasserbau.', P('mattingly', 'John Mattingly', 'Ingenieur und Patient'), E('pumpe', 0)],
    ['Der baute Pumpe um Pumpe. / Nummer {146|hundertsechsundvierzig} lief.', E('pumpe', 0), E('pumpe', 1)],
    ['Der Trick: Das Wasser kommt nicht am Stück, / sondern in kleinen Stößen.', E('puls', 0), E('puls', 1)],
    ['{1962|Neunzehnhundertzweiundsechzig} gründeten sie ihre Firma.', J(1962, 'die Firma')]
  ] },
  damen: { quellen: ['The Henry Ford Museum', 'Wikipedia, History of removal of leg and underarm hair'], s: [
    ['Der erste Damenrasierer war ein Männerrasierer.', E('rasierer', 0)],
    ['{1915|Neunzehnhundertfünfzehn} kam er in Amerika auf den Markt, / mit kleinerem Kopf und schönerer Schachtel.', J(1915, 'für Frauen'), E('rasierer', 1)],
    ['Der Grund war die Mode: / Kleider ohne Ärmel.', S('stars', 'die Mode'), E('kleid')],
    ['Plötzlich erklärten Anzeigen den Frauen, was da angeblich stört.', E('anzeige')],
    ['Ob du rasierst, entscheidest heute zum Glück du.', S('hand-thumbs-up', 'deine Sache')]
  ] }
};

/** Passen zu allem, was im Paket kommt. zu ist hier [Satz, Bilder …] und führt zu jedem Produkt. */
const BEI_ALLEN = {
  kinderpost: { quellen: ['Smithsonian Magazine', 'history.com'], s: [
    ['Früher konnte man Kinder mit der Post verschicken.', E('postkind')],
    ['Anfang {1913|neunzehnhundertdreizehn} startete in Amerika die Paketpost.', J(1913, 'die Paketpost startet')],
    ['Kurz darauf schickte ein Paar aus Ohio sein Baby zur Oma. / Porto: {15|fünfzehn} Cent.', E('postkind'), Z(15, 'Cent', 'bis zu Oma')],
    ['Die kleine May fuhr sogar über {100|hundert} Kilometer im Postzug mit.', E('lok')],
    ['Später hat die Post das verboten.', X('Kinderpost')]
  ], zu: ['Heute dürfen nur noch Dinge ins Paket. / Zum Beispiel das hier.', E('karton', 1), F] },
  luftpolster: { quellen: ['Smithsonian Magazine', 'Wikipedia, Bubble Wrap'], s: [
    ['Luftpolsterfolie sollte eine Tapete werden.', E('blasentapete')],
    ['{1957|Neunzehnhundertsiebenundfünfzig} schweißten zwei Erfinder zwei Duschvorhänge zusammen. / Dazwischen blieben lauter Luftblasen.', E('vorhaenge', 0), E('vorhaenge', 1)],
    ['An die Wand wollte sich das niemand kleben.', X('Tapete')],
    ['Auch als Dämmung fürs Gewächshaus fiel es durch.', S('flower2', 'Gewächshaus')],
    ['Dann packte ein Computerhersteller seine Rechner damit ein, / und die Folie hatte ihren Platz gefunden.', E('rechnerpaket'), E('vorhaenge', 1)]
  ], zu: ['Und was steckt heute im Paket? / Zum Beispiel das hier.', E('karton', 1), F] },
  strichcode: { quellen: ['Smithsonian Magazine', 'history.com'], s: [
    ['Der Strichcode wurde am Strand erfunden.', E('strand', 2)],
    ['{1949|Neunzehnhundertneunundvierzig} saß Joseph Woodland in Miami am Meer / und dachte an Morsezeichen.', P('woodland', 'Joseph Woodland', 'Miami Beach, 1949'), E('strand', 0)],
    ['Er zog vier Finger durch den Sand, / und aus Punkten wurden Striche.', E('strand', 1), E('strand', 2)],
    ['Im ersten Patent war der Code noch rund, wie eine Zielscheibe.', E('zielscheibe')],
    ['Erst {1974|neunzehnhundertvierundsiebzig} piepte er an der ersten Kasse, / auf einer Packung Kaugummi.', J(1974, 'die erste Kasse'), E('kaugummi')]
  ], zu: ['Bei uns piept keine Kasse. / Das hier kommt per Paket.', E('karton', 1), F] },
  einkaufswagen: { quellen: ['Smithsonian Magazine', 'history.com'], s: [
    ['Den Einkaufswagen wollte am Anfang niemand.', E('wagenkorb', 0)],
    ['{1937|Neunzehnhundertsiebenunddreißig} baute ihn Sylvan Goldman / aus Klappstuhl, Korb und Rollen.', P('goldman', 'Sylvan Goldman', 'Ladenbesitzer, Oklahoma'), E('klappstuhl')],
    ['Männer fanden ihn unmännlich, / und viele Frauen hatten genug Kinderwagen geschoben.', S('emoji-frown', 'unmännlich'), E('kinderwagen')],
    ['Also bezahlte er Leute dafür, dass sie damit durch den Laden liefen.', E('wagenkorb', 1)],
    ['Kurz darauf wollten ihn alle.', S('hand-thumbs-up', 'plötzlich alle')]
  ], zu: ['Und was kommt heute in den Warenkorb? / Zum Beispiel das hier.', S('cart3', 'Warenkorb'), F] },
  wellpappe: { quellen: ['FEFCO', 'Country Life'], s: [
    ['Wellpappe war mal für den Kopf.', E('hut', 0)],
    ['{1856|Achtzehnhundertsechsundfünfzig} ließen zwei Engländer gewelltes Papier patentieren, / als Futter für hohe Hüte.', J(1856, 'das Patent'), E('hut', 1)],
    ['{1871|Achtzehnhunderteinundsiebzig} schützte es dann zum ersten Mal Flaschen.', E('flaschen')],
    ['{1879|Achtzehnhundertneunundsiebzig} schnitt eine Maschine in Brooklyn Papiertüten aus Versehen durch.', E('karton', 0)],
    ['Ihr Besitzer ärgerte sich nicht lange. / Er machte daraus den Faltkarton.', S('lightbulb', 'eine Idee'), E('karton', 1)]
  ], zu: ['Und was liegt heute im Karton? / Zum Beispiel das hier.', E('karton', 1), F] },
  qrcode: { quellen: ['IEEE Spectrum', 'Wikipedia, Masahiro Hara'], s: [
    ['Der QR-Code stammt aus einem Brettspiel.', E('gobrett', 0)],
    ['{1992|Neunzehnhundertzweiundneunzig} suchte Masahiro Hara in Japan einen besseren Code für Autoteile.', P('hara', 'Masahiro Hara', 'Ingenieur, Japan')],
    ['In der Mittagspause spielte er Go, / und da sah er es: Schwarz und Weiß in einem Gitter.', E('gobrett', 0), E('gobrett', 1)],
    ['Für die Ecken suchte er monatelang ein Muster, / das auf Papier sonst kaum vorkommt.', E('qrcode', 0), E('qrcode', 1)],
    ['{1994|Neunzehnhundertvierundneunzig} war er fertig.', J(1994, 'der QR-Code')]
  ], zu: ['Ein Code zeigt immer auf etwas. / Dieses Video zeigt auf das hier.', E('qrcode', 1), F] }
};

const ZU = {
  56: 'dampf', 57: 'zahnbuerste', 58: 'titanic', 59: 'koerperfett', 60: 'barbier', 61: 'blauzahn', 62: 'faraday', 63: 'dunlop', 65: 'faraday', 68: 'usb', 69: 'mikrowelle', 71: 'maus', 76: 'kartoffel', 77: 'urkilo',
  78: 'taschenlampe', 80: 'schwitzen', 81: 'foen', 83: 'blauled', 84: 'munddusche', 85: 'franklin', 86: 'goethe', 87: 'blauled', 90: 'nylon', 91: 'krebs', 92: 'kessel', 93: 'wasserstrahl', 95: 'leeuwenhoek',
  96: 'volta', 97: 'volta', 98: 'barbier', 99: 'damen', 100: 'magdeburg', 101: 'booth', 103: 'mikrofon', 105: 'scheibe', 106: 'titanic', 107: 'uhrzeiger', 108: 'adler', 110: 'mond', 111: 'wachs', 112: 'frisbee',
  113: 'taschenlampe', 114: 'discokugel', 115: 'haare', 116: 'pfeffer', 117: 'vorhang', 118: 'maus', 119: 'nylon', 120: 'zuckerwatte'
};

/** Alle Geschichten für ein Produkt: seine eigene, die verwandten und die, die immer passen. */
const themenFuer = (id) => [ZU[id], ...Object.keys(THEMEN).filter((n) => n !== ZU[id] && THEMEN[n].zu?.[id])].filter(Boolean).map((n) => THEMEN[n]).concat(Object.values(BEI_ALLEN));

/** Wie ein Satz im Drehbuch steht: ohne Bildwechsel, Zahlen als Zahl. */
const lesbar = (text) => text.replace(/\{([^|}]+)\|[^}]+\}/g, '$1').replace(/ \/ /g, ' ');
/** Einen geänderten Satz gleichmäßig auf seine Bilder verteilen. */
const verteilt = (text, bilder) => { const w = text.split(/[\s|]+/).filter(Boolean), n = Math.min(bilder, w.length); return Array.from({ length: n }, (_, k) => w.slice(Math.round(w.length * k / n), Math.round(w.length * (k + 1) / n)).join(' ')).join(' / '); };

/** Text zerlegen: gesprochene Fassung, gezeigte Wörter mit Gewicht und die Stellen, an denen das Bild wechselt. */
function zerlege(text) {
  const stuecke = text.split(/(\{[^}]+\})/).map((s) => { const m = /^\{([^|]+)\|([^}]+)\}$/.exec(s); return m ? { zeige: m[1], sage: m[2] } : { zeige: s, sage: s }; });
  const sage = stuecke.map((s) => s.sage).join('').replace(/ \/ /g, ' ');
  const worte = [], wechsel = [];
  let offen = null;
  for (const s of stuecke) {
    const fest = s.zeige !== s.sage, teile = fest ? [s.zeige] : s.zeige.split(/(\s+)/);
    for (const t of teile) {
      if (!t) continue;
      if (/^\s+$/.test(t)) { offen = null; continue; }
      if (t === '/') { wechsel.push(worte.length); offen = null; continue; }
      const laut = fest ? s.sage : t, gewicht = laut.replace(/[^\p{L}\p{N}]/gu, '').length + 1.6 + (/[.!?:]$/.test(t) ? 5 : /,$/.test(t) ? 3 : 0);
      if (offen) { offen.w += t; offen.g += gewicht - 1.6; } else { offen = { w: t, g: gewicht }; worte.push(offen); }
      if (fest) offen = worte.at(-1);
    }
  }
  return { sage, worte, wechsel };
}

const TEXTE = { buerste: 1, strumpf: 1, pommes: 1, kartoffel: 1, reifen: 1, duese: 1, baer: 1, auto: 1 };
/** Zeichen in Bildern gleich als Umriss mitgeben, eigene Zeichnungen bleiben Namen. */
function bild(b) {
  if (b[0] === 'S') return b[1] === 'volume' ? ['S', umrisse('megaphone'), b[2]] : ['S', umrisse(b[1]), b[2]];
  if (b[0] === 'V') return ['V', ...b.slice(1, 3).map(([n, w]) => (TEXTE[n] ? [n, w] : [umrisse(n), w])), b[3]];
  return b;
}

/** Wie Papier, Karte und Schrift aussehen. Das erste Video ist das aus dem Menü. */
const PAPIER = [(_f, bunt) => (bunt ? { grund: _f.hell[1], akz: _f.akz } : { grund: '#F3EDE2', akz: '#B83A0B' }), (f) => ({ grund: f.hell[1], akz: f.akz, muster: 'karo' }), (f) => ({ grund: f.tief, akz: f.licht, muster: 'punkte', dunkel: 1 }), (f) => ({ grund: f.hell[0], akz: f.akz, muster: 'linien' })];

async function wissen(x) {
  const { p, i, sage, saat } = x, thema = x.wahl('thema', themenFuer(p.id), 'produkt'), farbe = farbwelt(x), stueck = x.stueck('ruhig', 'neugier', 'lofi');
  /** Satz der Geschichte, wie er im Drehbuch geändert wurde. */
  const satz = (name, [text, ...bilder]) => { const alt = lesbar(text), neu = x.text(name, alt); return [neu === alt ? text : verteilt(neu, bilder.length), ...bilder]; };
  const zu = Array.isArray(thema.zu) ? thema.zu : thema.zu?.[p.id] ? [thema.zu[p.id], F] : null;
  const folge = [...thema.s.map((s, n) => satz(n ? `satz${n}` : 'haken', s)), ...(zu ? [satz('uebergang', zu)] : []), [i.sagt[0], F], [PROFIL, ['F', 'link']]];
  const saetze = [], sprache = [];
  let t = .12;
  for (const [text, ...b] of folge) {
    const { sage: laut, worte, wechsel } = zerlege(text), stimme = await sage(laut);
    // Ohne Stimme bleibt jeder Satz so lange stehen, dass man ihn in Ruhe lesen kann
    const dauer = stimme ? stimme.dauer : Math.max(1.5, .5 + worte.length * .33) * (TEMPO[x.wunsch.tempo] || 1), summe = worte.reduce((n, w) => n + w.g, 0);
    let bis = 0;
    const zeiten = worte.map((w) => { const a = bis; bis += w.g; return [w.w, Math.round((t + .06 + (dauer - .12) * a / summe) * 1000) / 1000, Math.round((t + .06 + (dauer - .12) * bis / summe) * 1000) / 1000]; });
    const bilder = b.slice(0, wechsel.length + 1).map((x, n) => ({ ab: n ? zeiten[wechsel[n - 1]][1] - .1 : Math.max(0, t - .14), b: bild(x) }));
    saetze.push({ ab: t, bis: t + dauer, worte: zeiten, bilder });
    if (stimme) sprache.push({ ab: t, satz: stimme });
    t += dauer + .26;
  }
  const link = saetze.at(-1).ab, dauer = Math.max(t + .5, link + 2.4), frage = zerlege(folge[0][0]).worte.map((w) => w.w).join(' ');
  return {
    vorlage: '/studio/leinwand.html', musik: { stueck }, titelbild: Math.min(1.1, saetze[0].bis - .15), hook: frage,
    cfg: { stil: 'wissen', produkt: p.id, wort: i.wort, foto: freisteller(p.id), dauer, schlag: schlagVon(stueck), saat, farbe, papier: x.wahl('papier', PAPIER)(farbe, x.wunsch.farbe && x.wunsch.farbe !== 'original'), rahmen: x.wahl('rahmen', ['rund', 'foto', 'klebe']), unten: x.wahl('aufbau', [0, 1]), saetze, ende: ende(p), lieferzeit: lieferzeit(p) },
    beitrag: (() => { const b = beitrag({ gezeigt: [p], hook: frage, i, stimme: sprache.length > 0 }); return { ...b, text: `${b.text}\n\nQuellen: ${thema.quellen.join(' · ')}` }; })(),
    sprache
  };
}

module.exports = { wissen, THEMEN, BEI_ALLEN, ZU, zerlege, themenFuer };
