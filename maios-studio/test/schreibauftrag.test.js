// Prüft, was von den Sätzen des Texthelfers ins Video darf. Er schreibt frei, also muss hier alles hängen bleiben, was im Shop nicht steht,
// was in keine Werbung gehört und was der Film nicht zeigen kann. Die Beispiele hat das Modell so oder ähnlich wirklich geschrieben.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const A = require('../app/stile/schreibauftrag.js');
const { imBild, erzaehlt } = require('../app/stile/imbild.js');
const inhalte = require('../app/stile/inhalte.js');
const mehr = require('../app/stile/mehr.js');
const { plane, STILE } = require('../app/stile/plan.js');

const liste = require('../../products.json'), alle = new Map(liste.map((p) => [p.id, p])), ids = Object.keys(inhalte).filter((k) => /^\d+$/.test(k)).map(Number);
const quelle = Object.fromEntries(ids.map((id) => [id, A.belege([alle.get(id)])])), pruefe = (id, satz, zeile = 'Stimme', wunsch = '') => A.pruefe(satz, zeile, { quelle: quelle[id], wunsch });
const bleibt = (id, satz, zeile, wunsch) => assert.equal(pruefe(id, satz, zeile, wunsch), satz, `${id} ${zeile || 'Stimme'}: ${satz}`);
const faellt = (id, satz, zeile, wunsch) => assert.equal(pruefe(id, satz, zeile, wunsch), '', `${id} ${zeile || 'Stimme'}: ${satz}`);

test('Zahlen: Nur was im Shop steht, egal ob als Ziffer oder ausgeschrieben', () => {
  bleibt(92, 'Da passen 1,7 Liter rein.'); faellt(92, 'Da passen 3 Liter rein.'); bleibt(92, 'Da passen eins Komma sieben Liter rein.');
  faellt(92, 'Da passen sieben Liter rein.'); faellt(92, 'Zwei Komma sieben Liter Tee.'); faellt(92, 'Drei Komma sieben Liter Tee.');
  bleibt(57, 'Fünf Modi für jede Laune.'); faellt(57, 'Sechs Modi für jede Laune.');
  bleibt(96, 'Drei Geräte laden gleichzeitig.'); faellt(96, 'Vier Geräte laden gleichzeitig.');
  bleibt(83, 'Der Akku hält acht bis zwanzig Stunden.'); faellt(83, 'Der Akku hält dreißig Stunden.');
  faellt(92, 'Sieben Liter für alle.', '1'); faellt(92, 'Sieben Liter für alle.', 'Wende');
});

test('Zahlen: „ein Komma sieben“ wird richtiges Deutsch und bringt nichts zum Absturz', () => {
  assert.equal(pruefe(92, 'Da passen ein Komma sieben Liter rein.'), 'Da passen eins Komma sieben Liter rein.');
  faellt(92, 'Da passen paar Komma sieben Liter rein.');
});

test('Erzählen darf er frei: Uhrzeiten und Alltag sind keine Behauptung über das Produkt', () => {
  bleibt(92, 'Akku bei zwei Prozent.', 'Problem'); bleibt(113, 'Es ist 23 Uhr.', '1'); bleibt(92, 'Zum neunten Mal.', 'Versuch');
  faellt(92, 'Akku bei zwei Prozent.', 'Wende');
});

test('Eigenschaften: Was der Shop nicht nennt, fällt durch, und was dort steht, bleibt', () => {
  faellt(92, 'Kabellos und leise.', 'Wende'); faellt(113, 'Sie ist wasserdicht.'); faellt(92, 'Lädt per USB.');
  bleibt(92, 'Innen ist er aus Edelstahl.'); bleibt(105, 'Der Magnet hält sie fest.', 'Wende', 'Magnet');
});

test('Werbung: kein Heilversprechen, kein Superlativ, kein Preis, keine Adresse', () => {
  for (const s of ['Der Schmerz ist weg.', 'Die perfekte Lampe.', 'Der beste Kocher der Stadt.', 'Nie wieder kalter Tee.', 'Nur 19 €.', 'Mehr auf www.maiosshop.com.', 'Garantiert leise.', 'Statt 40 jetzt 20.', 'Das ist kein Kocher, das ist ein Erlebnis.']) faellt(92, s);
});

test('Fremde Marken: nur, wenn der Shop sie beim Produkt nennt, auch nicht auf Wunsch', () => {
  faellt(96, 'Alles grün, wir schauen Netflix.', 'Schluss');             // stand am 28.12.2026 so in einem fertigen Video
  faellt(96, 'Alles grün, wir schauen Netflix.', 'Schluss', 'ein Abend mit Netflix'); faellt(96, 'Netflixabend ohne Strom.', '1'); faellt(96, 'Das iPhone ist leer.', 'Problem');
  assert.equal(pruefe(96, 'Der Akku ist leer. Und Spotify schweigt.', 'Lage'), 'Der Akku ist leer.');
  bleibt(97, 'Das iPhone ist leer.', 'Problem'); bleibt(61, 'Jetzt läuft CarPlay.', 'Wende');
  bleibt(96, 'Alles grün, wir schauen weiter.', 'Schluss'); bleibt(96, 'Der Barbier wartet am Amazonas.', 'Lage');
});

test('Auch im Scherz nichts, was in keine Werbung gehört', () => {
  for (const s of ['Die Leiche liegt im Keller.', 'Opa liegt schon im Sarg.', 'Der Chef ist betrunken.', 'Scheiß drauf.']) faellt(92, s, 'Problem');
  bleibt(92, 'Alle kriegen Tee.', 'Schluss');                      // kein „Krieg“
  faellt(85, 'Noch besser für die Flammen.', 'Schluss');
  for (const s of ['Der Mörder ist der Gärtner.', 'Er ist für immer geheilt.']) assert.equal(A.pruefeIdee(`Thema: x.\nIdee: ${s}\n`), '');
  assert.equal(A.pruefeIdee('Thema: x.\nIdee: Papa sucht den "Schalter".\n'), 'Papa sucht den Schalter.');
});

test('Schreibweise: deutsche Anführungszeichen, keine Gedankenstriche, kein Bildzeichen, Punkt am Ende', () => {
  const g = (t) => pruefe(92, t, 'Lage');
  assert.equal(g('Montag — sieben Uhr'), 'Montag, sieben Uhr.');
  assert.equal(g('Papa ruft: "Tee!"'), 'Papa ruft: „Tee!“');
  assert.equal(g('"Es ist kalt."'), 'Es ist kalt.');
  assert.equal(g('Endlich Tee 🎉'), 'Endlich Tee.');
  assert.equal(g('oma wartet'), 'Oma wartet.');
});

test('Länge: Was der Film nicht fasst, wird am Satzende gekürzt; ein zu langer Einstieg fällt weg', () => {
  assert.equal(pruefe(92, 'Montag im Büro. Alle warten seit einer halben Ewigkeit auf den Tee.', 'Problem'), 'Montag im Büro.');
  faellt(92, 'Wer hat in der ganzen WG den Tee so?', '1');
});

test('Die Sätze der App bestehen dieselbe Prüfung', () => {
  const Z = ['Lage', 'Problem', 'Versuch', 'Wende', 'Schluss'], durch = [];
  let n = 0;
  const pr = (id, s, z) => { n++; if (!pruefe(id, s, z)) durch.push(`${id} ${z}: ${s}`); };
  for (const id of ids) {
    for (const s of [...inhalte[id].sagt, ...((mehr[id] || {}).sagt || []).flat()]) pr(id, s, 'Stimme');
    for (const a of [inhalte[id].akte, ...((mehr[id] || {}).akten || [])]) a.forEach((s, k) => pr(id, s, Z[k]));
    for (const h of [...inhalte[id].hooks, ...((mehr[id] || {}).hooks || [])]) pr(id, h.replace(/\|/g, ' '), '1');
  }
  assert.ok(n > 1000 && durch.length < 3, `${durch.length} von ${n}: ${durch.join(' ; ')}`);
});

test('Auftrag: Die Antwort beginnt mit Wunsch, Bild und dem, was der Film schon erzählt; geschrieben wird nur, was er zeigt', () => {
  const um = { ids: [92], bild: 'Ein Ritter.', wunsch: 'für Oma.', idee: 'Oma friert.', jetzt: { haken: 'Oma|friert.', da: 'Tee ist fertig.' } };
  assert.equal(A.anfang('Problem', um), 'Thema: Für Oma.\nIm Bild: Ein Ritter.\nIdee: Oma friert.\n1: Oma friert.\nProblem:');
  assert.deepEqual(A.noetig(['haken', 'lage', 'da']), ['1', '2', '3', '4', 'Problem', 'Wende']);
  assert.deepEqual(A.noetig(['sagt1']), ['Stimme']);
  // Das Leerzeichen gehört zum nächsten Wort: Stünde es schon im Anfang, finge das Modell mit Unsinn an
  assert.ok(A.form(['1', 'Problem']).startsWith('root ::= " " ') && A.form(['1', 'Problem']).includes('"Problem: "'));
  for (const [f, a] of A.VORSPANN) { assert.ok(!/undefined|NaN/.test(f + a)); assert.match(a, /^Thema: .+\n(?:Im Bild: .+\n)?Idee: .+\n1: /); }
});

test('Vorbilder: Sie halten die eigenen Regeln ein und handeln von nichts aus dem Shop', () => {
  const woerter = ids.map((id) => inhalte[id].wort.toLowerCase());
  for (const [f, a] of A.VORSPANN) {
    const wort = /^Produkt: \S+ ([^,\n]+)/.exec(f)[1].toLowerCase();
    assert.ok(!woerter.includes(wort), `${wort} gibt es im Shop`);
    for (const [z, s] of Object.entries(A.lies(a))) if (z !== 'Idee') assert.ok(!A.TABU.test(s) && A.pruefe(s, z, { quelle: f + a, wunsch: '' }) === s, `${z}: ${s} → ${A.pruefe(s, z, { quelle: f + a, wunsch: '' })}`);
  }
});

test('Jeder Stil: Der Texthelfer darf etwas schreiben und weiß, was zu sehen ist', async () => {
  for (const stil of Object.keys(STILE)) for (let n = 1; n <= 8; n++) {
    const p = await plane({ stil, produkte: [92], folge: { stil: n, produkt: n }, stimme: true, sage: async (text) => ({ text, ton: null, rate: 1, dauer: 2 }), liste, seite: async () => '/auftrag/seite.png' });
    const namen = A.schreibbar(stil, p.texte.map((t) => t.name)), bild = imBild(stil, p.cfg);
    assert.ok(namen.length, `${stil}: nichts zu schreiben`);
    assert.ok(!/undefined|null|\[object/.test(bild), `${stil}: ${bild}`);
    assert.ok(bild.length < 170 && (!bild || /[.?]$/.test(bild)), `${stil}: ${bild}`);
    if (bild) for (const s of erzaehlt(p.texte)) assert.ok(!s.includes('|'), s);
  }
});
