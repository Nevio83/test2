// Plan für das Pixel-Spiel: Problem → „Was nimmst du?“ → „Du erhältst:“ → Gegner → geschafft → die echte Karte.
// Die Stirnlampe behält ihre eigene Geschichte „Strom weg!“ (Marketing/cgi/spot/pixelspiel.html).

const fs = require('node:fs');
const path = require('node:path');
const { WURZEL } = require('../kern/pfade.js');
const { spur, PROFIL, schlagVon, ende, freisteller, aufSchlag } = require('./hilfen.js');

const DEN = { der: 'den', die: 'die', das: 'das' };
/**
 * ort: Schauplatz (leinwand/pixelwelt.js) · logo: vorher, nachher · gegner: [Bild, Name, „Ein … erscheint!“] · wurf: womit das Produkt trifft
 * falsch: zwei Dinge, die nicht helfen: [Auswahl, gesprochen, Requisit|null, Ausruf, Gesicht] · kann: drei Eigenschaften, kurz genug für das Fenster · fertig: Text nach dem Kampf
 */
const SPIEL = {
  56: { ort: 'bad', logo: ['DUNKLE', 'FUGE!', 'FUGE', 'HELL!'], gegner: ['fuge', 'Dunkle Fuge', 'Eine dunkle Fuge'], wurf: 'dampf', falsch: [['Zahnbürste', 'Die Zahnbürste?', 'zahnbuerste', 'Uff!', { augen: 'genervt', mund: 'auf' }], ['Licht ausmachen', 'Licht ausmachen?', 'dunkel', 'Weg!', { augen: 'froh', mund: 'froh' }]], kann: ['Wassertank 280 ml', '9-teiliges Zubehör', 'Kindersicherung'] },
  61: { ort: 'strasse', logo: ['KABEL', 'SALAT!', 'KABEL', 'WEG!'], gegner: ['kabelsalat', 'Kabelsalat', 'Ein Kabelsalat'], wurf: 'funk', falsch: [['Kabel entwirren', 'Das Kabel entwirren?', 'kabel', 'Hä?', { augen: 'genervt', mund: 'auf' }], ['Selber singen', 'Selber singen?', null, 'La la laa!', { augen: 'zu', mund: 'auf' }]], kann: ['CarPlay, Android Auto', 'Bluetooth 5.0', '5-GHz-WLAN'] },
  63: { ort: 'garageRad', logo: ['REIFEN', 'PLATT!', 'REIFEN', 'PRALL!'], gegner: ['reifen', 'Platter Reifen', 'Ein platter Reifen'], wurf: 'luft', falsch: [['Selber pusten', 'Selber pusten?', null, 'Pfff!', { augen: 'weit', mund: 'pust' }], ['Schieben', 'Schieben?', null, 'Uff!', { augen: 'genervt', mund: 'auf' }]], kann: ['stoppt beim Zieldruck', 'bis 150 PSI', 'LED-Licht'] },
  69: { ort: 'buero', logo: ['KEIN', 'NETZ!', 'NETZ', 'DA!'], gegner: ['funkloch', 'Funkloch', 'Ein Funkloch'], wurf: 'funk', falsch: [['Laptop hochhalten', 'Den Laptop hochhalten?', 'laptop', 'Hier? Hier?', { augen: 'weit', mund: 'auf' }], ['Im Flur arbeiten', 'Im Flur arbeiten?', null, 'Na toll.', { augen: 'genervt', mund: 'zu' }]], kann: ['Vier Antennen', '2,4 GHz und 5 GHz', 'WPS-Taste'] },
  78: { ort: 'garageAuto', logo: ['ZU', 'DUNKEL!', 'LICHT', 'AN!'], gegner: ['motorraum', 'Dunkler Motorraum', 'Ein dunkler Motorraum'], wurf: 'licht', falsch: [['Handy in den Mund', 'Das Handy in den Mund?', null, 'Mmpf!', { augen: 'genervt', mund: 'handy' }], ['Blind schrauben', 'Blind schrauben?', 'dunkel', 'Autsch!', { augen: 'weit', mund: 'auf' }]], kann: ['2 Leuchten im Set', 'Magnetfuß und Haken', 'Kopf knickbar'] },
  83: { ort: 'schlafen', logo: ['ÖDE', 'DECKE!', 'WELLEN', 'AN!'], gegner: ['langeweile', 'Langeweile', 'Die Langeweile'], wurf: 'wellen', falsch: [['Handy gucken', 'Aufs Handy gucken?', 'handy', 'Schon wieder.', { augen: 'genervt', mund: 'zu' }], ['Schafe zählen', 'Schafe zählen?', null, '… 4812.', { augen: 'weit', mund: 'zu' }]], kann: ['16 RGB-Farben', '8–20 Stunden', 'Laden über USB-C'] },
  86: null,
  91: { ort: 'kueche', logo: ['BRILLE', 'FETTIG!', 'BRILLE', 'BLITZT!'], gegner: ['fettfilm', 'Fettfilm', 'Ein Fettfilm'], wurf: 'blasen', falsch: [['Mit dem T-Shirt', 'Mit dem T-Shirt?', 'brille', 'Schmiert!', { augen: 'genervt', mund: 'auf' }], ['Weniger gucken', 'Weniger gucken?', null, 'Hallo?', { augen: 'zu', mund: 'zu' }]], kann: ['0,8 l Becken', '18 Zeitstufen', 'Heizfunktion'] },
  96: { ort: 'bahnhof', logo: ['AKKU', 'LEER!', 'AKKU', 'LÄDT!'], gegner: ['akku', 'Leerer Akku', 'Ein leerer Akku'], wurf: 'blitz', falsch: [['Steckdose suchen', 'Eine Steckdose suchen?', null, 'Besetzt!', { augen: 'weit', mund: 'auf' }], ['Mit Leuten reden', 'Mit Leuten reden?', null, 'Äh …', { augen: 'weit', mund: 'zu' }]], kann: ['20.000 mAh', 'Schnellladen bis 45 W', 'bis zu 3 Geräte'] },
  97: { ort: 'konzert', logo: ['NOCH', '3 %!', 'AKKU', 'LÄDT!'], gegner: ['akku', 'Drei Prozent', 'Drei Prozent', { text: '3 %' }], wurf: 'blitz', falsch: [['Kabel holen', 'Das Kabel holen?', 'kabelhand', 'Zu Hause!', { augen: 'weit', mund: 'auf' }], ['Nicht filmen', 'Nicht filmen?', null, 'Niemals!', { augen: 'genervt', mund: 'auf' }]], kann: ['5.000 mAh', 'Schnellladen mit 20 W', 'ausklappbarer Ständer'] },
  101: { ort: 'sofaFleck', logo: ['ROTER', 'FLECK!', 'FLECK', 'WEG!'], gegner: ['rotwein', 'Rotweinfleck', 'Ein Rotweinfleck'], wurf: 'wasser', falsch: [['Kissen drauf', 'Ein Kissen drauf?', 'kissen', 'Sieht keiner.', { augen: 'auf', mund: 'froh' }], ['Sofa umdrehen', 'Das Sofa umdrehen?', null, 'Uff!', { augen: 'genervt', mund: 'auf' }]], kann: ['sprüht und saugt', 'Frischwassertank 1 l', 'Polsterbürste'] },
  105: { ort: 'winter', logo: ['ALLES', 'EIS!', 'FREIE', 'SICHT!'], gegner: ['eis', 'Eisschicht', 'Eine Eisschicht'], wurf: 'magnet', falsch: [['Bankkarte', 'Die Bankkarte?', 'karte', 'Kratz!', { augen: 'genervt', mund: 'zu' }], ['Auf Juni warten', 'Auf Juni warten?', null, 'Brrr!', { augen: 'zu', mund: 'auf' }]], kann: ['9 Magnete', 'Seitenflügel', 'gegen Eis und Schnee'] },
  112: { ort: 'sofaKatze', logo: ['KATZE', 'GÄHNT!', 'KATZE', 'RENNT!'], gegner: ['katze', 'Gelangweilte Katze', 'Eine gelangweilte Katze'], wurf: 'scheibe', falsch: [['Gut zureden', 'Gut zureden?', null, 'Bitte!', { augen: 'weit', mund: 'froh' }], ['Vase festkleben', 'Die Vase festkleben?', null, 'Puh.', { augen: 'genervt', mund: 'zu' }]], kann: ['10 Flugscheiben', 'per Knopfdruck', 'Laden über USB'], besiegt: 'Katze beschäftigt!' }
};
SPIEL[86] = { ort: 'camping', logo: ['KEIN', 'KAFFEE!', 'KAFFEE', 'DA!'], gegner: ['wecker', 'Sieben Uhr früh', 'Sieben Uhr früh'], wurf: 'kaffee', falsch: [['Kalt trinken', 'Kalt trinken?', 'tasse', 'Brrr!', { augen: 'zu', mund: 'auf' }], ['Weiterschlafen', 'Weiterschlafen?', null, 'Zzz …', { augen: 'zu', mund: 'zu' }]], kann: ['ohne Strom', 'für Kapseln', 'Von Hand drücken'] };

const lang = (s, ohne) => (s ? s.dauer : ohne);

/** „Strom weg!“ mit der Stirnlampe: dieselbe Geschichte, die Zeiten richten sich nach der Stimme. */
async function stirnlampe({ p, sage }) {
  const TEXT = ['Der Strom ist weg!', 'Und der Sicherungskasten?', 'Natürlich im Keller.', 'Was nimmst du?', 'Das Handy in den Mund?', 'Du erhältst: die Stirnlampe!', 'Und zwei freie Hände.', 'Hell.', 'Gedimmt.', 'SOS.', 'Kopf neigen.', 'Vorsicht, Bauklotz!', 'Ein Kellermonster erscheint!', 'Zoom!', 'Nur die Katze.', 'Mit deiner Socke.', 'Der Strom ist wieder da.', 'Und die Lampe? Die gibt es wirklich.', PROFIL];
  const s = []; for (const t of TEXT) s.push(await sage(t));
  const d = s.map((x) => lang(x, 0)), z = { aus: .5 }, m = Math.max;
  z.satz2 = m(1.85, d[0] + .35); z.fahrt = z.satz2 + m(1.15, d[1] - .1); z.satz3 = z.fahrt + .2; z.wahl = z.satz3 + m(2, d[2] + .5);
  z.handy = z.wahl + m(1, d[3] + .15); z.kerze = z.handy + m(1.6, d[4] + .35); z.pust = z.kerze + .35; z.waehle = z.pust + .45; z.nimm = z.waehle + .2; z.fund = z.nimm + .4;
  z.haende = z.fund + m(2.4, d[5] + .3); z.treppe = z.haende + m(1.2, d[6] + .15); z.hell = z.treppe + .05; z.gedimmt = z.hell + m(.6, d[7] + .08); z.sos = z.gedimmt + m(.75, d[8] + .08); z.los = z.sos + m(.8, d[9]); z.neigen = z.los + .2; z.klotz = z.neigen + m(.75, d[10] + .05); z.sprung = z.klotz + .35;
  z.monster = z.klotz + m(1.65, d[11] + .4); z.zoom = z.monster + m(1.9, d[12] + .2); z.miau = z.zoom + .65; z.nur = z.zoom + m(1.25, d[13] + .3); z.socke = z.nur + m(.75, d[14] + .05); z.kasten = z.socke + m(.9, d[15] + .15);
  z.klack = z.kasten + .5; z.licht = z.klack + .3; z.karte = z.licht + m(1.6, d[16] + .4); z.frage = z.karte + .95; z.preis = z.karte + m(1.7, d[17] - .5); z.link = z.preis + m(1, d[17] - (z.preis - z.karte) + .3);
  const ab = [.1, z.satz2 + .05, z.satz3 + .05, z.wahl + .1, z.handy + .1, z.fund + .1, z.haende + .05, z.hell + .05, z.gedimmt + .05, z.sos + .05, z.neigen + .02, z.klotz, z.monster + .1, z.zoom, z.nur, z.socke, z.licht + .2, z.karte + .1, z.link];
  const E = [[z.aus, 'schalter', 1], [z.aus + .02, 'knall', .5], [z.fahrt, 'whoosh', .5], [z.wahl, 'whoosh', .4], [z.wahl + .7, 'pixel', .6], [z.handy, 'fehler', .5], [z.kerze, 'pixel', .6], [z.pust, 'luft', .6], [z.waehle, 'pixel', .6], [z.nimm, 'muenze', .8], [z.fund, 'steigt', .5], [z.fund + .45, 'muenze', 1], [z.haende, 'pop', .6], [z.hell, 'klick', .8], [z.gedimmt, 'klick', .8], [z.sos, 'pieps', .6], [z.neigen, 'wisch', .4], [z.sprung, 'steigt', .5], [z.monster, 'tief', 1], [z.zoom, 'klick', .8], [z.zoom + .12, 'glanz', .5], [z.kasten, 'wisch', .4], [z.klack, 'klack', 1], [z.licht, 'schimmer', .7], [z.licht + .75, 'muenze', .8], [z.karte + .05, 'papier', .8], [z.karte + .85, 'schimmer', .5], [z.preis, 'stempel', .8], [z.link, 'klick', .8]];
  return {
    vorlage: '/Marketing/cgi/spot/pixelspiel.html', musik: { stueck: 'konsole' }, titelbild: .3, hook: 'Der Strom ist weg!', ereignisse: E.map(([t, typ, staerke]) => ({ t, typ, staerke })),
    cfg: { ...JSON.parse(fs.readFileSync(path.join(WURZEL, 'Marketing', 'cgi', 'spot', '113_stirnlampe_pixelspiel.json'), 'utf8')), produkt: p.id, dauer: m(z.link + 1.7, z.link + d[18] + .5), zeiten: z },
    sprache: spur(...s.map((satz, n) => [ab[n], satz]))
  };
}

async function pixelspiel({ p, i, sage, saat }) {
  if (p.id === 113) return stirnlampe({ p, sage });
  const S = SPIEL[p.id];
  if (!S) throw new Error('Für dieses Produkt gibt es kein Pixel-Spiel.');
  const stueck = 'konsole', schlag = schlagVon(stueck), [, name, erscheint] = S.gegner, mehrzahl = erscheint === 'Drei Prozent' ? 'erscheinen' : 'erscheint';
  const s = {}; for (const [n, t] of Object.entries({ ort: i.akte[0], not: i.akte[1], frage: 'Was nimmst du?', eins: S.falsch[0][1], zwei: S.falsch[1][1], fund: `Du erhältst: ${DEN[i.der]} ${i.wort}!`, da: `${erscheint} ${mehrzahl}!`, kampf: i.sagt[0], sieg: 'Geschafft!', dazu: i.sagt[1], echt: 'Und das gibt es wirklich.', profil: PROFIL })) s[n] = await sage(t);
  const m = Math.max, z = { ort: 0 };
  z.not = m(1.35, lang(s.ort, 0) + .25);
  z.wahl = aufSchlag(z.not + m(1.75, lang(s.not, 0) + .55), schlag);
  z.eins = z.wahl + m(.95, lang(s.frage, 0) + .15); z.zwei = z.eins + m(1.3, lang(s.eins, 0) + .55); z.nimm = z.zwei + m(1.25, lang(s.zwei, 0) + .5);
  z.fund = aufSchlag(z.nimm + .45, schlag);
  z.kampf = aufSchlag(z.fund + m(2, lang(s.fund, 0) + .35), schlag);
  z.kann = z.kampf + m(1.65, lang(s.da, 0) + .35);
  const dauer = m(4.3, lang(s.kampf, 0) + .15), takt = dauer / 3; z.hiebe = [0, 1, 2].map((n) => z.kann + .35 + n * takt);
  z.besiegt = z.kann + dauer + .1;
  z.sieg = aufSchlag(z.besiegt + 1, schlag);
  const dazu = z.sieg + lang(s.sieg, 0) + .2;
  z.karte = aufSchlag(m(z.sieg + 2, s.dazu ? dazu + lang(s.dazu, 0) + .2 : 0), schlag);
  z.wisch = z.karte + .8; z.preis = z.karte + m(1.55, lang(s.echt, 0) * .8); z.link = z.karte + m(2.3, lang(s.echt, 0) + .35);
  return {
    vorlage: '/studio/leinwand.html', musik: { stueck }, titelbild: .3, hook: `${S.logo[0][0]}${S.logo[0].slice(1).toLowerCase()} ${S.logo[1][0]}${S.logo[1].slice(1).toLowerCase()}`,
    cfg: { stil: 'pixelspiel', produkt: p.id, foto: freisteller(p.id), wort: i.wort, dauer: m(z.link + 1.9, z.link + lang(s.profil, 0) + .5), schlag, saat, z, ...S, gegner: { bild: S.gegner[0], name, da: [erscheint, `${mehrzahl}!`], ...S.gegner[3] }, falsch: S.falsch.map(([wahl, , ding, ruf, gesicht]) => ({ wahl, ding, ruf, gesicht })), texte: [i.akte[0], i.akte[1]], fertig: i.akte[4], ende: ende(p) },
    sprache: spur([.1, s.ort], [z.not + .05, s.not], [z.wahl + .1, s.frage], [z.eins + .05, s.eins], [z.zwei + .05, s.zwei], [z.fund + .1, s.fund], [z.kampf + .15, s.da], [z.kann + .1, s.kampf], [z.sieg + .05, s.sieg], [dazu, s.dazu], [z.karte + .15, s.echt], [z.link, s.profil])
  };
}

module.exports = { pixelspiel, PIXELSPIEL: [...Object.keys(SPIEL).map(Number), 113] };
