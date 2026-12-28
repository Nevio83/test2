// Prüft den Texthelfer ohne sein Modell: Laden, Weitermachen nach Aussetzern, Prüfsumme, und was er mit Antworten anfängt.
// Der Download läuft gegen einen kleinen Server hier, geschrieben wird von einer Attrappe.

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const crypto = require('node:crypto');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Texthelfer, MODELL } = require('../app/kern/texthelfer.js');
const A = require('../app/stile/schreibauftrag.js');

const INHALT = crypto.createHash('sha512').update('Maios').digest(), DATEI = Buffer.concat(Array.from({ length: 30000 }, (_, i) => Buffer.concat([INHALT, Buffer.from(String(i))])));
const SHA = crypto.createHash('sha256').update(DATEI).digest('hex');
let wo, server, adresse, anfragen, tut, nr = 0;

before(async () => {
  wo = fs.mkdtempSync(path.join(os.tmpdir(), 'maios texthelfer ä '));
  server = http.createServer((q, a) => {
    if (q.url === '/modell') { a.writeHead(302, { location: '/lager' }).end(); return; }   // Hugging Face leitet auch um
    const ab = Number((/bytes=(\d+)-/.exec(q.headers.range || '') || [0, 0])[1]);
    anfragen.push(ab);
    tut(a, ab, anfragen.length);
  });
  await new Promise((ja) => server.listen(0, '127.0.0.1', ja));
  adresse = `http://127.0.0.1:${server.address().port}/modell`;
});
after(() => { server.closeAllConnections(); server.close(); fs.rmSync(wo, { recursive: true, force: true }); });

const gib = (a, ab, bis = DATEI.length) => { a.writeHead(ab ? 206 : 200, { 'content-length': DATEI.length - ab }); a.write(DATEI.subarray(ab, bis)); if (bis === DATEI.length) a.end(); };
const ganz = (a, ab) => gib(a, ab);
/** Texthelfer in einem neuen Ordner. bereite() ist stillgelegt, solange kein starte mitkommt. */
function neu({ modell = {}, starte, melde } = {}) {
  anfragen = [];
  const t = new Texthelfer({ ordner: path.join(wo, `fall ${++nr}`), hole: fetch, melde, starte, modell: { datei: 'm.gguf', groesse: DATEI.length, sha: SHA, url: adresse, ...modell } });
  if (!starte) t.bereite = async () => {};
  return t;
}

test('Laden: folgt der Umleitung, meldet den Fortschritt und liegt erst nach der Prüfsumme an seinem Platz', async () => {
  const staende = [], t = neu({ melde: (s) => staende.push(s) });
  tut = (a, ab) => { gib(a, ab, 400000); setTimeout(() => a.write(DATEI.subarray(400000, 800000)), 300); setTimeout(() => a.end(DATEI.subarray(800000)), 600); };
  assert.deepEqual([t.stand().art, t.stand().geladen], ['fehlt', 0]);
  await t.hole();
  assert.equal(t.stand().art, 'bereit');
  assert.ok(fs.readFileSync(t.ziel).equals(DATEI));
  assert.ok(!fs.existsSync(t.teil));
  assert.ok(staende.some((s) => s.art === 'laedt' && s.geladen > 0 && s.geladen < DATEI.length), 'kein Zwischenstand');
});

test('Laden: reißt die Verbindung ab, geht es an derselben Stelle weiter', async () => {
  const t = neu();
  tut = (a, ab, wievielte) => { if (wievielte === 1) { gib(a, ab, 700000); setTimeout(() => a.destroy(), 100); } else gib(a, ab); };
  await t.hole();
  assert.equal(anfragen.length, 2);
  assert.ok(anfragen[1] > 0 && anfragen[1] <= 700000, `weiter bei ${anfragen[1]}`);
  assert.ok(fs.readFileSync(t.ziel).equals(DATEI));
});

test('Laden: Anhalten behält das Geladene, auch über einen Neustart der App', async () => {
  const t = neu();
  tut = (a, ab) => gib(a, ab, 600000);
  const laeuft = t.hole();
  while (!fs.existsSync(t.teil) || fs.statSync(t.teil).size < 600000) await new Promise((ja) => setTimeout(ja, 20));
  t.halt();
  await laeuft;
  assert.deepEqual([t.stand().art, t.stand().geladen, t.stand().fehler], ['fehlt', 600000, '']);
  const danach = new Texthelfer({ ordner: t.ordner, hole: fetch, modell: t.modell });
  danach.bereite = async () => {};
  assert.equal(danach.stand().geladen, 600000);
  tut = ganz;
  const weiter = danach.hole();
  assert.deepEqual([danach.stand().art, danach.stand().geladen], ['laedt', 600000], 'springt beim Weiterladen auf 0');
  await weiter;
  assert.equal(anfragen.at(-1), 600000);
  assert.ok(fs.readFileSync(danach.ziel).equals(DATEI));
});

test('Laden: kann der Server nicht mittendrin anfangen, beginnt es sauber von vorn', async () => {
  const t = neu();
  fs.mkdirSync(t.ordner, { recursive: true });
  fs.writeFileSync(t.teil, DATEI.subarray(0, 5000));
  tut = (a) => gib(a, 0);
  await t.hole();
  assert.ok(fs.readFileSync(t.ziel).equals(DATEI));
});

test('Laden: eine beschädigte Datei wird verworfen und nie benutzt', async () => {
  const t = neu({ modell: { sha: '0'.repeat(64) } });
  tut = ganz;
  await t.hole();
  assert.equal(t.stand().art, 'fehlt');
  assert.match(t.stand().fehler, /beschädigt/);
  assert.ok(!fs.existsSync(t.ziel) && !fs.existsSync(t.teil));
});

test('Laden: reicht der Platz nicht, sagt es das vorher', async () => {
  const t = neu({ modell: { groesse: 9e17 } });
  await t.hole();
  assert.match(t.stand().fehler, /zu wenig Platz/);
  assert.equal(anfragen.length, 0);
});

test('Entfernen räumt alles weg und geht auch, während noch geladen wird', async () => {
  const t = neu();
  tut = (a, ab) => gib(a, ab, 300000);
  const laeuft = t.hole();
  while (!anfragen.length) await new Promise((ja) => setTimeout(ja, 20));
  await t.loesche();
  await laeuft;
  assert.ok(!fs.existsSync(t.ordner));
  assert.deepEqual([t.stand().art, t.stand().geladen], ['fehlt', 0]);
});

test('Die feste Fassung des Modells hat Größe, Prüfsumme und eine Adresse, die sich nicht ändert', () => {
  assert.match(MODELL.url, /^https:\/\/huggingface\.co\/[^/]+\/[^/]+\/resolve\/[0-9a-f]{40}\//);
  assert.match(MODELL.sha, /^[0-9a-f]{64}$/);
  assert.ok(MODELL.url.endsWith(MODELL.datei) && MODELL.groesse > 1e9);
});

// ---- Schreiben ----

const LAMPE = require('../../products.json').find((p) => p.id === 113), NAMEN = ['haken', 'lage', 'da', 'sagt1', 'fakt1'];
const GUT = { Idee: 'Papa sucht im Zelt den Schalter.', 1: 'Papa sagt: Ich sehe alles.', 2: 'Nacht im Wald.', 3: 'Wer hat das Licht?', 4: 'Da raschelt was.', Problem: 'Es ist stockdunkel.', Wende: 'Dann geht die Lampe an.', Stimme: 'Das Licht geht dahin, wo du hinschaust.' };
/** Attrappe des Schreibers. antworte(zeile, auftrag, wievielter) liefert den Text einer Zeile; ohne Angabe den aus GUT. haengt: diese Aufträge werden nie fertig. */
function attrappe(antworte = () => undefined, haengt = []) {
  const p = Object.assign(new EventEmitter(), { connected: true, stderr: null, auftraege: [], disconnect() { p.connected = false; setImmediate(() => p.emit('exit', 0)); } });
  p.send = (m) => {
    if (!m.frage) return;
    const wievielter = p.auftraege.push(m);
    const zeilen = [m.anfang.slice(m.anfang.lastIndexOf('\n') + 1, -1), ...[...m.form.matchAll(/"([^" ]+(?: 2)?): "/g)].map((x) => x[1])];
    let raus = m.anfang;
    zeilen.forEach((z, i) => { raus += `${i ? `${z}:` : ''} ${antworte(z, m, wievielter) ?? GUT[z]}\n`; });
    setImmediate(() => { for (const stueck of raus.match(/[^]{1,9}/g)) p.emit('message', { nr: m.nr, stueck }); if (!haengt.includes(wievielter)) p.emit('message', { nr: m.nr, fertig: true }); });
  };
  setImmediate(() => p.emit('message', { bereit: true }));
  return p;
}
const schreibt = (antworte, haengt) => { const p = attrappe(antworte, haengt); return [neu({ starte: () => p }), p]; };
const FILM = { stil: 'claymation', produkte: [LAMPE], wunsch: 'lustig, beim Zelten mit Papa', namen: NAMEN };

test('Schreiben: erst die Idee, dann alle Sätze des Films; Angaben bleiben, wie sie sind', async () => {
  const [t, p] = schreibt(), teile = [], e = await t.schreib(FILM, (x) => teile.push(structuredClone(x)));
  t.schliesse();
  assert.equal(e.idee, GUT.Idee);
  assert.deepEqual(e.texte, { haken: GUT[1], lage: GUT.Problem, da: GUT.Wende, sagt1: GUT.Stimme });
  assert.equal(e.einstiege.length, 4);
  assert.equal(p.auftraege.length, 2);
  assert.ok(p.auftraege[1].anfang.includes(`Idee: ${GUT.Idee}\n1:`), 'die Sätze kennen die Idee nicht');
  assert.ok(teile.some((x) => x.idee && x.idee.length < GUT.Idee.length), 'die Idee erscheint nicht schon beim Schreiben');
  assert.ok(teile.some((x) => x.texte.haken && !x.texte.sagt1), 'die Sätze erscheinen nicht nach und nach');
});

test('Schreiben: Was nicht stimmt, wird noch einmal geschrieben und sonst weggelassen', async () => {
  let mal = 0;
  const [t] = schreibt((z) => (z === 'Wende' ? (++mal === 1 ? 'Sie ist wasserdicht.' : undefined) : z === 'Stimme' ? 'Sie leuchtet garantiert perfekt.' : undefined)), e = await t.schreib(FILM);
  t.schliesse();
  assert.equal(e.texte.da, GUT.Wende);
  assert.equal(e.texte.sagt1, undefined);
});

test('Schreiben: Eine Idee, die in keine Werbung gehört, wird verworfen', async () => {
  const [t, p] = schreibt((z, m, wievielter) => (z === 'Idee' && wievielter === 1 ? 'Der Schmerz ist für immer weg.' : undefined)), e = await t.schreib(FILM);
  t.schliesse();
  assert.equal(e.idee, GUT.Idee);
  assert.equal(p.auftraege.length, 3);
});

test('Ein einzelner Satz: nur er wird geschrieben, passend zum Rest, und nie einer, den es schon gab', async () => {
  const saetze = ['Es ist stockdunkel.', 'Niemand sieht etwas.', 'Der Weg ist weg.'], [t, p] = schreibt((z, m, w) => saetze[w - 1]);
  const e = await t.schreib({ ...FILM, nur: 'lage', idee: GUT.Idee, jetzt: { haken: 'Papa kennt|den Weg.', lage: 'Es ist stockdunkel.' }, nicht: ['Niemand sieht etwas.'] });
  t.schliesse();
  assert.deepEqual(e.texte, { lage: 'Der Weg ist weg.' });
  assert.ok(p.auftraege.every((m) => m.anfang.endsWith(`Idee: ${GUT.Idee}\n1: Papa kennt den Weg.\nProblem:`)), p.auftraege[0].anfang);
});

test('Derselbe Wunsch noch einmal bekommt eine Zutat dazu, damit etwas anderes entsteht', async () => {
  const [t, p] = schreibt();
  await t.schreib(FILM);
  await t.schreib({ ...FILM, nochmal: 1 });
  t.schliesse();
  const wunsch = (m) => /Wunsch: (.*)$/.exec(m.frage)[1];
  assert.equal(wunsch(p.auftraege[0]), FILM.wunsch);
  assert.ok(A.ZUTATEN.some((z) => wunsch(p.auftraege[2]) === `${FILM.wunsch}, ${z}`), wunsch(p.auftraege[2]));
});

test('Anhalten und ein neuer Auftrag beenden den laufenden', async () => {
  const [t] = schreibt(undefined, [1, 4]), laeuft = () => new Promise((ja) => { const e = t.schreib(FILM, () => ja([e])); });
  const [erster] = await laeuft(), zweiter = t.schreib({ ...FILM, wunsch: 'kurz' });
  assert.equal(await erster, null);
  assert.equal((await zweiter).idee, GUT.Idee);
  const [dritter] = await laeuft();
  t.still();
  assert.equal(await dritter, null);
  t.schliesse();
});

test('Stürzt der Schreiber ab, gibt es eine Meldung, mit der man etwas anfangen kann', async () => {
  const p = attrappe();
  p.send = () => setImmediate(() => p.emit('exit', 3221225477));
  const t = neu({ starte: () => p }), laut = console.error;
  console.error = () => {};
  try { await assert.rejects(t.schreib(FILM), (f) => /Texthelfer/.test(f.klartext)); } finally { console.error = laut; }
  assert.equal(t.schreiber, null, 'beim nächsten Mal fängt er nicht neu an');
});

test('Bild: Zeigt der Stil eine Szene, kennt der Texthelfer sie und erzählt deren Geschichte statt der allgemeinen', async () => {
  const [t, p] = schreibt(), bild = 'Ein Ritter sucht nachts etwas.', erzaehlt = ['Ein Ritter zieht los.', 'Er fand erst mal gar nichts.'];
  await t.schreib({ ...FILM, bild, erzaehlt });
  await t.schreib(FILM);
  t.schliesse();
  const [mit, , ohne] = p.auftraege;
  assert.ok(mit.frage.includes(`Geschichte bisher: ${erzaehlt.join(' ')}`) && mit.frage.includes(`Im Bild: ${bild}`), mit.frage);
  assert.ok(mit.anfang.endsWith(`Im Bild: ${bild}\nIdee:`), mit.anfang);
  assert.ok(!/Im Bild/.test(ohne.frage + ohne.anfang));
});
