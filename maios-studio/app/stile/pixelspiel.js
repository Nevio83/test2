// Plan für das Pixel-Spiel: Problem → „Was nimmst du?“ → „Du erhältst:“ → Gegner → geschafft → die echte Karte.
// Je Produkt gibt es drei Level (pixeldaten.js), passend zur kleinen Geschichte, die dieses Video erzählt.
// Die Stirnlampe hat dazu ihr eigenes, von Hand gebautes Spiel „Strom weg!“ (Marketing/cgi/spot/pixelspiel.html).

const fs = require('node:fs');
const path = require('node:path');
const { WURZEL } = require('../kern/pfade.js');
const { spur, PROFIL, schlagVon, ende, freisteller, aufSchlag, flach } = require('./hilfen.js');
const { farbton } = require('./farben.js');
const { TEMPO } = require('./neue/geruest.js');
const LEVEL = require('./pixeldaten.js');

const DEN = { der: 'den', die: 'die', das: 'das' };
/** Zur Konsolenmusik passen auch Mittelalter und Druck. */
const MUSIK = ['konsole', 'mittelalter', 'druck'];
const lang = (s, ohne) => (s ? s.dauer : ohne);

/** „Strom weg!“ mit der Stirnlampe: dieselbe Geschichte, die Zeiten richten sich nach der Stimme. */
async function stirnlampe({ p, sage, stueck }) {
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
    vorlage: '/Marketing/cgi/spot/pixelspiel.html', musik: { stueck: stueck(...MUSIK) }, titelbild: .3, hook: 'Der Strom ist weg!', ereignisse: E.map(([t, typ, staerke]) => ({ t, typ, staerke })),
    cfg: { ...JSON.parse(fs.readFileSync(path.join(WURZEL, 'Marketing', 'cgi', 'spot', '113_stirnlampe_pixelspiel.json'), 'utf8')), produkt: p.id, dauer: m(z.link + 1.7, z.link + d[18] + .5), zeiten: z },
    sprache: spur(...s.map((satz, n) => [ab[n], satz]))
  };
}

/** Die Pixelschrift kennt Umlaute und é; andere Akzente fallen weg, ebenso Zeichen, die es dort nicht gibt. */
const pixel = (text) => text.replace(/(?<=\s)à(?=\s)/g, 'zu').normalize('NFD').replace(/(?<![aouAOU])\u0308|(?<!e)\u0301|[\u0300\u0302-\u0307\u0309-\u036f]/g, '').normalize('NFC').replace(/[^ !-~äöüÄÖÜß€°„“”’–…·×é]/g, '');

/** Auf zwei etwa gleich lange Zeilen verteilen: „OPA HAT|ALLES!“. */
function zweizeilig(text) {
  const w = text.split(' '), je = w.slice(1).map((_, k) => [w.slice(0, k + 1).join(' '), w.slice(k + 1).join(' ')]);
  return je.sort((a, b) => Math.max(...a.map((s) => s.length)) - Math.max(...b.map((s) => s.length)))[0].join('|');
}

/** „akku:text=1 %“ → ['akku', { text: '1 %' }]. */
function zerlege(angabe) {
  const [name, ...rest] = angabe.split(':');
  return [name, Object.fromEntries(rest.map((r) => { const [k, v = true] = r.split('='); return [k, v]; }))];
}

const MEHRZAHL = /^(Zwei|Drei|Zehn|Zwölf|Null|Einunddreißig)\b/;

async function pixelspiel(x) {
  const { p, i, sage, saat } = x, [wurf, auswege, ...level] = LEVEL[p.id], L = x.wahl('akte', level, 'produkt');
  if (p.id === 113 && L === level[0] && x.original) return stirnlampe(x);
  const [wo, vorher, nachher, wer, wen, weg, schild] = L, ort = wo.replace(/[!*]/g, ''), [bild, wie] = zerlege(wer), [wurfname, ...wurfwie] = wurf.split(/[:,]/);
  const stueck = x.stueck(...MUSIK), schlag = schlagVon(stueck), hook = x.text('haken', zweizeilig(vorher)), jubel = x.text('jubel', zweizeilig(nachher)), gegner = x.text('gegner', wen), da = `${gegner} ${MEHRZAHL.test(gegner) ? 'erscheinen' : 'erscheint'}!`;
  // Zwei Auswege, die nicht helfen: einer gehört zur Geschichte, der andere wechselt
  const eigene = Array.isArray(weg[0]) ? weg : [weg, x.wahl('ausweg', auswege, 'produkt')], falsch = (x.wahl('reihe', [0, 1], 'produkt') ? [...eigene].reverse() : eigene).map(([wahl, ruf, gesicht, ding], n) => { const [augen, mund] = gesicht.split(' '); return { wahl: x.text(`ausweg${n + 1}`, wahl), ruf, ding, gesicht: { augen, mund } }; });
  const kann = i.fakten.slice(0, 3), fertig = i.akte[4];
  const s = {}; for (const [n, t] of Object.entries({ ort: i.akte[0], not: i.akte[1], frage: 'Was nimmst du?', eins: `${falsch[0].wahl}?`, zwei: `${falsch[1].wahl}?`, fund: `Du erhältst: ${DEN[i.der]} ${i.wort}!`, da, kampf: i.sagt[0], sieg: 'Geschafft!', dazu: i.sagt[1], echt: 'Und das gibt es wirklich.', profil: PROFIL })) s[n] = await sage(flach(t));
  const mal = TEMPO[x.wunsch.tempo] || 1, m = (mind, satz) => Math.max(mind * mal, satz), z = { ort: 0 };
  z.not = m(1.35, lang(s.ort, 0) + .25);
  z.wahl = aufSchlag(z.not + m(1.75, lang(s.not, 0) + .55), schlag);
  z.eins = z.wahl + m(.95, lang(s.frage, 0) + .15); z.zwei = z.eins + m(1.3, lang(s.eins, 0) + .55); z.nimm = z.zwei + m(1.25, lang(s.zwei, 0) + .5);
  z.fund = aufSchlag(z.nimm + .45, schlag);
  z.kampf = aufSchlag(z.fund + m(2, lang(s.fund, 0) + .35), schlag);
  z.kann = z.kampf + m(1.65, lang(s.da, 0) + .35);
  const dauer = m(4.3, lang(s.kampf, 0) + .15), takt = dauer / 3; z.hiebe = [0, 1, 2].map((n) => z.kann + .35 + n * takt);
  z.besiegt = z.kann + dauer + .1;
  z.sieg = aufSchlag(z.besiegt + 1, schlag);
  const dazu = z.sieg + lang(s.sieg, 0) + .2, ton = farbton('pixelspiel', x);
  z.karte = aufSchlag(Math.max(z.sieg + 2 * mal, s.dazu ? dazu + lang(s.dazu, 0) + .2 : 0), schlag);
  z.wisch = z.karte + .8; z.preis = z.karte + Math.max(1.55, lang(s.echt, 0) * .8); z.link = z.karte + Math.max(2.3, lang(s.echt, 0) + .35);
  return {
    vorlage: '/studio/leinwand.html', musik: { stueck }, titelbild: .3, hook: flach(hook),
    cfg: {
      stil: 'pixelspiel', produkt: p.id, foto: freisteller(p.id), wort: i.wort, dauer: Math.max(z.link + 1.9, z.link + lang(s.profil, 0) + .5), schlag, saat, z, ...(ton && { ton }),
      ort, eigen: wo.includes('!'), nacht: wo.includes('*'), ...(schild && { schild }), logo: [hook, jubel].map((l) => pixel(l.toUpperCase()).split('|').map((q) => q.trim())),
      gegner: { bild, wie, name: pixel(gegner.replace(/^(Eine?|Der|Die|Das) (?!Prozent)/, '')).replace(/^./, (c) => c.toUpperCase()), da: pixel(da) }, wurf: { name: wurfname, wie: wurfwie },
      falsch: falsch.map((f) => ({ ...f, wahl: pixel(f.wahl) })), kann: kann.map(pixel), texte: [i.akte[0], i.akte[1]].map(pixel), fertig: pixel(fertig), ...(bild === 'katze' && { besiegt: 'Katze beschäftigt!' }), ende: ende(p)
    },
    sprache: spur([.1, s.ort], [z.not + .05, s.not], [z.wahl + .1, s.frage], [z.eins + .05, s.eins], [z.zwei + .05, s.zwei], [z.fund + .1, s.fund], [z.kampf + .15, s.da], [z.kann + .1, s.kampf], [z.sieg + .05, s.sieg], [dazu, s.dazu], [z.karte + .15, s.echt], [z.link, s.profil])
  };
}

module.exports = { pixelspiel };
