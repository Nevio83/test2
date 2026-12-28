// Prüft, was die App auf der Festplatte und mit fertigen Videos macht: Ordner, Aufträge, Preise, Ton und Bild.
//   npm test            braucht ffmpeg im Pfad oder MAIOS_FFMPEG
// Läuft auch mit der fertigen Windows-Exe: ELECTRON_RUN_AS_NODE=1 "Maios Studio.exe" test/kern.test.js

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const fsp = require('node:fs/promises');
const ff = require('../app/kern/ffmpeg.js');
const film = require('../app/kern/film.js');
const ton = require('../app/kern/ton.js');
const { Ablage, Datei, sauber, verschiebe } = require('../app/kern/ablage.js');
const { Werkstatt, verstaendlich } = require('../app/kern/werkstatt.js');
const { Shop } = require('../app/kern/shop.js');
const { Entwurf, BUEHNE } = require('../app/kern/entwurf.js');
const { Stimme, sprechbar, RATE } = require('../app/kern/stimme.js');
const { STIMME, stilDatei, teile } = require('../app/kern/pfade.js');

let ordner, nr = 0;
before(() => { ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'maios studio ä ')); });
after(() => fs.rmSync(ordner, { recursive: true, force: true }));
const frisch = (...namen) => {
  const wo = path.join(ordner, `fall-${++nr}`), orte = namen.map((n) => path.join(wo, n));
  fs.mkdirSync(wo, { recursive: true });
  fs.writeFileSync(path.join(wo, 'gesperrt'), 'kein Ordner');
  return new Ablage({ daten: path.join(wo, 'daten'), ordner: orte });
};

test('Ordner: Lässt Windows den ersten nicht zu, nimmt die App den nächsten und merkt ihn sich', async () => {
  // „gesperrt“ ist eine Datei, darunter lässt sich nichts anlegen: genau das ENOENT vom Laptop
  const a = frisch('gesperrt/Videos', 'Videos');
  assert.ok(a.videos.endsWith(path.join('gesperrt', 'Videos')));
  const p = await a.neuerPfad('Zerlegt, Test', 'mp4');
  assert.equal(path.basename(path.dirname(p)), 'Videos');
  assert.ok(!p.includes('gesperrt'));
  assert.equal(a.videos, path.dirname(p));
  assert.equal(new Ablage({ daten: a.daten, ordner: a.orte }).videos, path.dirname(p), 'nach dem Neustart vergessen');
});

test('Ordner: Die eigene Wahl geht vor; ist sie weg, geht trotzdem nichts verloren', async () => {
  const a = frisch('Videos'), eigen = path.join(ordner, 'Mein Stick');
  await a.schreib({ ordner: eigen });
  assert.equal(path.dirname(await a.neuerPfad('A', 'mp4')), eigen);
  await a.schreib({ ordner: path.join(path.dirname(a.daten), 'gesperrt', 'Stick') });
  assert.equal(path.basename(path.dirname(await a.neuerPfad('A', 'mp4'))), 'Videos');
});

test('Ordner: Geht gar keiner, kommt ein verständlicher Satz', async () => {
  const a = frisch('gesperrt/a', 'gesperrt/b');
  await assert.rejects(a.neuerPfad('A', 'mp4'), (f) => /anderen Ordner/.test(verstaendlich(f)));
});

test('Namen: verbotene Zeichen fallen weg, vorhandene Dateien bleiben', async () => {
  assert.equal(sauber('Dies oder das: „A/B“? <1>. '), 'Dies oder das „AB“ 1');
  assert.equal(sauber('???'), 'Clip');
  const a = frisch('Videos'), eins = await a.neuerPfad('Edel', 'mp4');
  fs.writeFileSync(eins, 'x');
  assert.equal(path.basename(await a.neuerPfad('Edel', 'mp4')), 'Edel 2.mp4');
});

test('Einstellungen: Eine beschädigte Datei wird aufgehoben statt überschrieben', () => {
  const d = path.join(ordner, 'kaputt.json');
  fs.writeFileSync(d, '{"a":');
  assert.deepEqual(new Datei(d, []).wert, []);
  assert.equal(fs.readFileSync(d + '.defekt', 'utf8'), '{"a":');
});

test('Fehler: aus Kürzeln des Systems werden Sätze ohne Kürzel', () => {
  for (const [f, soll] of [[{ code: 'ENOSPC', message: 'ENOSPC: no space left on device' }, /kein Platz/], [new Error("ENOENT: no such file or directory, mkdir 'C:\\Users\\x\\Videos'"), /nicht zu finden/], [{ code: 'EPERM', message: 'x' }, /nicht schreiben/], [{ code: 'EBUSY', message: 'x' }, /anderen Programm/]]) {
    assert.match(verstaendlich(f), soll);
    assert.doesNotMatch(verstaendlich(f), /E[A-Z]{4,}/);
  }
  assert.equal(verstaendlich(new Error('Mit Internet klappt es.')), 'Mit Internet klappt es.');
  assert.match(verstaendlich(new Error('ffmpeg endete mit 1')), /^Beim Rechnen ist etwas schiefgegangen\. .*ffmpeg endete mit 1$/);
});

test('Shop: Preis und Bestand kommen frisch, unbekannte Produkte sind gekennzeichnet, Ausverkauftes fehlt', async () => {
  const liste = path.join(ordner, 'products.json'), a = frisch('Videos');
  fs.writeFileSync(liste, JSON.stringify([1, 2, 3, 4].map((id) => ({ id, name: `P${id}`, price: 10, inStock: true, shippingTime: '3-8 Werktage', tags: ['pfeffer', 'mühle'] }))));
  const live = [{ id: 1, price: 12.5, inStock: true }, { id: 2, price: 10, inStock: false }, { id: 3, price: 10, inStock: true }, { id: 7, price: 1 }, { id: 8, price: 1 }];
  const s = new Shop({ ablage: a, liste, inhalte: { 1: {}, 2: {}, 3: {}, 4: {} }, hole: async () => ({ ok: true, json: async () => live }) });
  assert.equal(s.menue().length, 4, 'ohne Abgleich gilt die mitgelieferte Liste');
  assert.equal(s.menue()[0].suche, 'pfeffer mühle', 'die Schlagwörter des Shops gehören zur Suche');
  const m = await s.frische();
  assert.deepEqual(m.map((p) => [p.id, p.fehlt]), [[1, false], [3, false], [4, true]]);
  assert.equal(s.liste().find((p) => p.id === 1).price, 12.5);
  assert.equal(s.liste().find((p) => p.id === 1).shippingTime, '3-8 Werktage');
  s.hole = async () => ({ ok: true, json: async () => ({ wartung: true }) });
  await assert.rejects(s.frische());
  assert.equal(s.liste().find((p) => p.id === 1).price, 12.5, 'eine kaputte Antwort darf nichts löschen');
});

/** Ein Meister, der nur so tut: legt drei Dateien ab oder scheitert, je nach Stil. */
const falscherMeister = () => {
  const d = path.join(ordner, 'meister.js');
  fs.writeFileSync(d, `const fs=require('fs'),path=require('path');const a=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),o=path.dirname(process.argv[2]),m=(x)=>process.stdout.write('@@'+JSON.stringify(x)+'\\n');
    process.stdin.on('end',()=>process.exit(9));process.stdin.resume();
    m({schritt:'plan'});
    if(a.stil==='kaputt'){m({fehler:"EPERM: operation not permitted, open 'x'"});process.exit(1)}
    if(a.stil==='stumm')process.exit(3);
    if(a.stil!=='ewig'){m({schritt:'bilder',anteil:.5});for(const n of ['film.mp4','ohne-musik.mp4','plakat.jpg'])fs.writeFileSync(path.join(o,n),n+JSON.stringify([a.folge,a.wunsch]));
    m({fertig:{film:path.join(o,'film.mp4'),ohneMusik:path.join(o,'ohne-musik.mp4'),plakat:path.join(o,'plakat.jpg'),dauer:9.5,titel:'Dampfreiniger',produkte:a.produkte,stimme:null,pruefung:[],grafik:true}});process.exit(0)}`);
  return d;
};
const werkstatt = (ablage = frisch('Videos')) => {
  const warten = new Map();
  const w = new Werkstatt({ ablage, shop: { liste: () => [] }, umgebung: {}, meister: falscherMeister(), melde: (a) => { if (['fertig', 'fehler', 'abgebrochen'].includes(a.stand) && warten.has(a.id)) warten.get(a.id)(a); } });
  return { w, ablage, ende: (a) => new Promise((ja) => { if (['fertig', 'fehler', 'abgebrochen'].includes(a.stand)) ja(a); else warten.set(a.id, ja); }) };
};

test('Werkstatt: fertige Videos landen mit Namen im Ordner, jedes Mal in einer anderen Fassung', async () => {
  const { w, ablage, ende } = werkstatt(), [a, b] = await w.mache([1, 2].map(() => ({ stil: 'edel', stilName: 'Edel', produkte: [56], name: 'Dampfreiniger', wunsch: { farbe: 'blau', unsinn: 1 } })));
  await ende(a);
  await ende(b);
  assert.deepEqual([a.stand, b.stand], ['fertig', 'fertig']);
  assert.equal(path.basename(a.ergebnis.datei), 'Edel, Dampfreiniger.mp4');
  assert.equal(path.basename(b.ergebnis.datei), 'Edel, Dampfreiniger 2.mp4');
  assert.equal(path.basename(path.dirname(a.ergebnis.ohneMusik)), 'Ohne Musik');
  // Fassung und Wunsch kommen beim Meister an, Unbekanntes nicht
  assert.equal(fs.readFileSync(b.ergebnis.datei, 'utf8'), `film.mp4${JSON.stringify([{ stil: 2, produkt: 2 }, { farbe: 'blau' }])}`);
  assert.equal(ablage.liste().length, 2);
  assert.deepEqual(fs.readdirSync(path.join(ablage.daten, 'zwischen')), [], 'Zwischendateien bleiben liegen');
});

test('Werkstatt: Nach einem Fehler geht es mit dem nächsten Auftrag weiter', async () => {
  const { w, ende } = werkstatt(), [a, b, c] = await w.mache(['kaputt', 'stumm', 'edel'].map((stil) => ({ stil, stilName: stil, produkte: [1], name: 'x' })));
  await Promise.all([a, b, c].map(ende));
  assert.deepEqual([a.stand, b.stand, c.stand], ['fehler', 'fehler', 'fertig']);
  assert.match(a.fehler, /nicht schreiben/);
  assert.match(b.fehler, /unerwartet stehen geblieben \(3\)/);
});

test('Werkstatt: Abbrechen beendet den laufenden Auftrag und nimmt wartende heraus', async () => {
  const { w, ablage, ende } = werkstatt(), [a, b] = await w.mache(['ewig', 'edel'].map((stil) => ({ stil, stilName: stil, produkte: [1], name: 'x' })));
  await new Promise((ja) => setTimeout(ja, 400));
  w.brich(b.id);
  w.brich(a.id);
  await ende(a);
  assert.deepEqual([a.stand, b.stand, w.offen, ablage.liste().length], ['abgebrochen', 'abgebrochen', 0, 0]);
});

test('Fassungen: Jedes Video bekommt die nächste Nummer seines Stils und seines Produkts, auch nach einem Neustart', async () => {
  const auftrag = (stil, id, folge) => ({ stil, stilName: stil, produkte: id ? [id] : [], name: 'x', folge }), nummern = (l) => l.map((a) => [a.folge.stil, a.folge.produkt]);
  const { w, ablage, ende } = werkstatt(), eins = await w.mache([auftrag('edel', 92), auftrag('edel', 56), auftrag('spot', 92), auftrag('ring')]);
  assert.deepEqual(nummern(eins), [[1, 1], [2, 1], [1, 2], [1, 1]]);
  await Promise.all(eins.map(ende));
  const zwei = werkstatt(new Ablage({ daten: ablage.daten, ordner: ablage.orte })), l = await zwei.w.mache([auftrag('edel', 92), auftrag('ring')]);
  assert.deepEqual(nummern(l), [[3, 3], [2, 2]]);
  await Promise.all(l.map(zwei.ende));
});

test('Fassungen: Was jemand ausgesucht hat, bleibt, und die anderen weichen aus', async () => {
  const { w, ende } = werkstatt(), auftrag = (folge) => ({ stil: 'edel', stilName: 'Edel', produkte: [92], name: 'x', folge });
  const l = await w.mache([auftrag(), auftrag({ stil: 1, produkt: 1 }), auftrag(), auftrag({ stil: 'x', produkt: -1 })]);
  assert.deepEqual(l.map((a) => a.folge.stil), [2, 1, 3, 4]);
  assert.equal(new Set(l.map((a) => a.folge.produkt)).size, 4);
  assert.deepEqual(w.naechste('edel', [92]), { stil: 5, produkt: 5 });
  await Promise.all(l.map(ende));
});

test('Fassungen: Videos aus älteren Fassungen der App zählen mit', async () => {
  const a = frisch('Videos');
  await a.schreib({ zaehler: { 'edel:92': 2, 'spot:92': 1, 'edel:56': 1, 'katalog:92+76': 1 } });
  assert.deepEqual(werkstatt(a).w.naechste('edel', [92]), { stil: 4, produkt: 5 });
});

test('Vorschau: Das Drehbuch liegt nur auf der Bühne, und die gibt nichts anderes heraus', async () => {
  const liste = require('../../products.json'), e = new Entwurf({ shop: { liste: () => liste } }), lies = async (ort) => { const a = await e.liefere(new Request(`${BUEHNE}${ort}`)); return [a.status, await a.text()]; };
  const eins = await e.mache({ stil: 'crayon-book', produkte: [113], folge: { stil: 1, produkt: 1 }, wunsch: { texte: { haken: 'Papa sucht das Licht.' } } });
  assert.ok(eins.adresse.startsWith(`${BUEHNE}/`) && eins.texte.some((t) => t.name === 'haken' && t.vorgabe !== t.text) && eins.schreibbar.includes('haken') && /Monster/.test(eins.bild));
  const plan = new URL(eins.adresse).searchParams.get('cfg');
  assert.ok((await lies(plan))[1].includes('Papa sucht'));
  assert.match((await lies(new URL(eins.adresse).pathname))[1], /buehne\.js/);
  for (const ort of ['/auftrag/99.json', '/../haupt.js', '/kern/texthelfer.js', '/studio/../kern/shop.js']) assert.equal((await lies(ort))[0], 404, ort);
  for (let n = 2; n < 9; n++) await e.mache({ stil: 'edel', produkte: [92], folge: { stil: n, produkt: n } });
  assert.equal((await lies(plan))[0], 404, 'alte Entwürfe bleiben liegen');
});

test('Adressen: Kein Weg führt aus dem Ordner der App heraus', () => {
  for (const p of ['/../x', '/a/%2e%2e/b', '/a\\..\\b', '/c:/windows', '/%00', '/%zz']) assert.equal(teile(p), null, p);
  assert.equal(stilDatei('/auftrag/x.json', null), null);
  assert.ok(fs.existsSync(stilDatei('/products.json')));
  assert.ok(fs.existsSync(stilDatei('/Marketing/cgi/node_modules/three/build/three.module.js')));
  assert.equal(stilDatei('/Marketing/cgi/node_modules/electron/index.js'), null);
});

test('Verschieben klappt auch, wenn das Ziel schon da ist', async () => {
  const a = path.join(ordner, 'von'), b = path.join(ordner, 'nach');
  fs.writeFileSync(a, 'neu'); fs.writeFileSync(b, 'alt');
  await verschiebe(a, b);
  assert.equal(fs.readFileSync(b, 'utf8'), 'neu');
  assert.ok(!fs.existsSync(a));
});

test('Film: Aus zwei Teilen, Klang und Musik wird eine Datei nach den Regeln von TikTok', async () => {
  const p = (n) => path.join(ordner, n), dauer = 4;
  for (const [i, farbe] of [[0, 'red'], [1, 'blue']]) await ff.lauf(['-f', 'lavfi', '-i', `color=${farbe}:s=1080x1920:r=30:d=2`, ...film.BILD, '-preset', 'ultrafast', '-g', '60', p(`teil-${i}.mp4`)]);
  await film.fuege([0, 1].map((i) => p(`teil-${i}.mp4`)), p('bild.mp4'));
  const m = await ton.mische({ dauer, ereignisse: [[.5, 'klick'], [1.2, 'whoosh'], [2, 'schlag', 2]], klangDb: 0, sprache: [], musik: { datei: ton.musikDatei('house'), db: -4, ab: 0 } });
  await ton.schreibeWav(p('roh.wav'), m.mit);
  await film.pegle(p('roh.wav'), p('ton.wav'));
  await film.vertone(p('bild.mp4'), p('ton.wav'), p('film.mp4'), 'Ä „Test“', dauer);
  const d = await ff.daten(p('film.mp4')), punkte = await film.pruefe(p('film.mp4'));
  assert.deepEqual([d.codec, d.b, d.h, Math.round(d.fps), d.ton], ['h264', 1080, 1920, 30, true]);
  assert.ok(Math.abs(d.dauer - dauer) < .1, `Länge ${d.dauer}`);
  assert.deepEqual(punkte.filter((x) => !x.ok), []);
});

test('Stimme: Zahlen und Einheiten werden so gesprochen, wie man sie liest', () => {
  for (const [ein, aus] of [['Bis 150 W Leistung', 'Bis einhundertfünfzig Watt Leistung'], ['1,7 l', 'eins Komma sieben Liter'], ['3-in-1', 'drei in eins'], ['4.000 mAh', 'viertausend Milliamperestunden'], ['21 V', 'einundzwanzig Volt'],
    // Eigene Texte dürfen alles enthalten
    ['Seit 1954 im Einsatz.', 'Seit neunzehnhundertvierundfünfzig im Einsatz.'], ['1900 war alles anders.', 'neunzehnhundert war alles anders.'], ['1.700 mal', 'eintausendsiebenhundert mal'], ['1200 mAh', 'eintausendzweihundert Milliamperestunden'], ['Im Jahr 2026', 'Im Jahr zweitausendsechsundzwanzig'],
    ['Zum 4. Mal?', 'Zum vierten Mal?'], ['Der 3. Versuch, am 21. Tag.', 'Der dritte Versuch, am einundzwanzigsten Tag.'], ['Ich nehme die 4. Und du?', 'Ich nehme die vier. Und du?'],
    ['Um 7:30 klingelt es.', 'Um sieben Uhr dreißig klingelt es.'], ['1:00 Uhr nachts', 'ein Uhr nachts'], ['Für 33,99 €.', 'Für dreiunddreißig Euro neunundneunzig.'], ['Keine 20 €!', 'Keine zwanzig Euro!'], ['nur 5,00 Euro', 'nur fünf Euro'], ['4× USB-C', 'vier mal U S B C'], ['5 V/2 A', 'fünf Volt/zwei Ampere'], ['2,4 GHz mit 300 Mbit/s', 'zwei Komma vier Gigahertz mit dreihundert Megabit pro Sekunde']]) assert.equal(sprechbar(ein), aus);
});

test('Stimme: ein Satz, ohne Internet gesprochen', { skip: !Stimme.da(STIMME) && 'Sprachmodell nicht da' }, async () => {
  const t = await new Stimme(STIMME).sprich('Der Dampfreiniger macht ordentlich Dampf.', 'mann'), sekunden = t.length / RATE;
  assert.ok(sekunden > 1.5 && sekunden < 5, `${sekunden} s`);
  assert.ok(Math.sqrt(t.reduce((s, x) => s + x * x, 0) / t.length) > .02, 'zu leise');
});
