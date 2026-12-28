// Welches Zeichen zu einem Satz passt, auch zu einem, den der Nutzer oder der Texthelfer gerade erst geschrieben hat. Die erste Regel,
// die greift, gewinnt; Namen wie in wennfragen.js. Findet sich nichts, entscheidet die Rolle des Satzes in der Geschichte.

const REGELN = [
  [/katze|kater\b/, '#katze'], [/popcorn|chips|kino|film|serie/, 'film'], [/pommes|kartoffel/, '#pommes'], [/\bofen|backofen|gratin|blech/, '#backofen'], [/pizza|teig|mehl|kuchen|back|torte|geburtstag/, 'cake2'],
  [/mädels|hochzeit/, 'people'], [/zahn|zähne/, '#zahn'], [/kaffee|espresso|\btee\b|café|frühstück|tasse|die maschine/, 'cup-hot'], [/kühlschrank|tiefkühl|\beis\b|minibar/, 'snow2'], [/gemüse|salat|\böl\b|ölflasche/, '#salat'],
  [/koch|pfanne|\bei\b|suppe|küche|dunstabzug|rezept/, '#topf'], [/silvester|party|feier|stimmung|wunderkerze/, 'stars'], [/festival|camping|zelt|hering/, '#zelt'], [/gipfel|(?<![a-zäöü])berg|wander|\btal\b|wald/, 'tree'],
  [/dusche|shampoo|\bbad\b|badezimmer|wanne|armaturen|tropft|läuft\.|wasser/, 'droplet'], [/lenkrad|parken|parkplatz|auto|abbiegen|navi|bäcker|lack\b|felgen|bremsstaub|reifen|rückbank/, 'car-front'],
  [/\brad\b|fahrrad|mountainbike/, 'bicycle'], [/fußball|nachspielzeit|stadion|\bball\b/, '#ball'], [/urlaub|koffer|reise|hotel|flughafen|\bgate\b|fliegst|kulturbeutel/, 'suitcase2'],
  [/meer|strand|sommer|sonnencreme|sonne|\bgrad\b|glüht|august|hitze/, 'sun'], [/schnee|minus|winter(?!garten)|frost|november/, 'snow'], [/regen|kirmes|stiefel/, 'cloud-rain'],
  [/bildschirm|monitor/, 'display'], [/homeoffice|laptop|büro|schreibtisch|tastatur|abgabe|referat|videocall/, 'laptop'], [/router|wlan|balken/, 'wifi'], [/kabel|steckdose|netzteil|stecker|leiste/, 'plug'],
  [/akku|prozent|\blädt|strom|aufladen/, 'battery'], [/handy|anruf|telefon/, 'phone'], [/sicherung/, 'lightning'], [/lampe|licht|glühbirne|kerze|leucht/, 'lightbulb'],
  [/nacht|dunkel|hellwach|\bbett\b|schlaf|kissen|decke\b|abend|monster/, 'moon-stars'], [/geschenk|pralinen|krawatte|socken\b|\bopa\b/, 'gift'], [/bart|rasier|klinge|pinzette|trimmer|schere|nase/, 'scissors'], [/haar|föhn|mütze|turban|fächer/, 'wind'],
  [/putz|lappen|schmutz|fleck|dreck|fettfinger|tuch|kleb|kratz|\brand\b|teppich|kakao|stumpf|staub|sauber|schlimmer|braun|zeitungspapier/, 'bucket'], [/sofa|couch/, '#sofa'], [/fenster|wintergarten|rauslehnen|von außen/, 'window'], [/garten|balkon|blume|vase/, 'flower1'],
  [/training|fitness|studio|dreimal|muskel/, 'person-arms-up'], [/treppe|aufzug|joggen|heimweg|laufen|draußen/, 'person-walking'], [/rücken|nacken|krumm|verspann/, 'person-standing'], [/schrank|regal|schublade|lade\b|packung|einkauf|spüle/, 'archive'],
  [/schraube|bohr|werkzeug|hämmer|(?<!finger)nagel\b|löcher|reparier|wackelt/, 'tools'], [/keller|\btür|dachboden/, 'door-closed'], [/wohnung|umzug|auszug|einzug|vermieter|zuhause|stock\b/, 'house-door'], [/\bring\b|schmuck|glänz|krone/, 'gem'], [/brille/, 'eyeglasses'],
  [/zettel|anleitung|lesen|liste|buch|bücher|briefmarke/, 'journal-text'], [/\bsuch|gesucht|absuch|wo ist|finde|welche|\bwem\b|nadel|faden/, 'search'], [/take|video|kamera/, 'camera-video'], [/musik|konzert|lied/, 'music-note-beamed'], [/\blaut|lärm|stumm|schweigt|hört|versteht|vertonen/, 'soundwave'],
  [/waage|kilo|gramm|gewicht|löffel|\bzahl\b/, 'speedometer2'], [/flasche|wein\b/, 'cup-straw'], [/euro|teuer|geld|münze/, 'credit-card'], [/kinder|\bkind\b|papa|mama|\boma\b|eltern|gäste|leute|freunde|kollegen|nachbar|\bwg\b|besuch|jemand|alle\b/, 'people'],
  [/samstag|sonntag|montag|dienstag|mittwoch|donnerstag|freitag|wochenende|neujahr|termin|\btag\b|tage\b|gestern/, 'calendar-event'], [/morgens|aufsteh|halb wach|früh/, 'sunrise'], [/uhr\b|stunde|minute|pause|schnell|warte|gleich|sofort|\bspät/, 'clock'],
  [/peinlich|aua|autsch|bäh|streit|blamabel|nein|puh|lieber nicht|niemals|frech/, 'emoji-grimace'], [/schade|müde|kaputt|leer|leider|weit und breit|nicht mehr/, 'emoji-frown'], [/bürste|pinsel/, 'brush'], [/\bhand\b|hände|knopf|drück/, 'hand-index-thumb'], [/\?$/, 'question-lg'], [/!$/, 'exclamation-triangle']
];
const ROLLE = { haken: 'lightbulb', lage: 'calendar-event', problem: 'emoji-frown', notloesung: 'question-lg' };

/** Name des Zeichens zu einem Satz: Eigene Zeichnungen beginnen mit #, die übrigen kommen aus Bootstrap Icons. */
function sinnbild(satz, rolle = 'lage') {
  const t = satz.toLowerCase().replace(/[|*]/g, ' ');
  return (REGELN.find(([r]) => r.test(t)) || [0, ROLLE[rolle]])[1];
}

module.exports = { sinnbild };
