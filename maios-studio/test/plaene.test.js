// Jeder Stil muss mit jedem lieferbaren Produkt einen vollständigen Drehplan liefern, mit und ohne Stimme. Und kein Video darf wie das vorige aussehen.

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { plane, STILE } = require('../app/stile/plan.js');
const { wechsel, eigenerText, zweizeiler } = require('../app/stile/regie.js');
const { stilDatei, STILMENUE } = require('../app/kern/pfade.js');
const { KLAENGE } = require('../app/kern/ton.js');
const inhalte = require('../app/stile/inhalte.js');
const menue = require('../app/stile/menue.js');
const { wuerfel, farbenVon } = require('../app/stile/hilfen.js');

const liste = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'products.json'), 'utf8'));
const da = liste.filter((p) => inhalte[p.id] && p.inStock !== false).map((p) => p.id), stile = Object.keys(STILE);
global.window = {};
require(path.join(STILMENUE, 'stile.js')); require(path.join(STILMENUE, 'neue-stile.js'));
const imMenue = new Map([...window.STILE, ...window.NEUE].map((s) => [s.id, s]));
const sage = async (text) => ({ text, ton: null, rate: 44100, dauer: .28 + text.length * .062 });
const mache = (stil, produkte, n, mehr = {}) => plane({ stil, produkte, folge: { stil: n, produkt: n }, sage: mehr.stimme ? sage : async () => null, liste, seite: async () => '/auftrag/seite.png', ...mehr });

test('Die App kennt genau die Stile aus dem Stil-Menü, und jeder hat einen eigenen Clip', () => {
  assert.deepStrictEqual(stile.filter((s) => !imMenue.has(s)), []);
  assert.deepStrictEqual([...imMenue.keys()].filter((s) => !STILE[s]), []);
  const clip = (s) => path.join(...(window.NEUE.includes(s) ? [__dirname, '..', 'app', 'oberflaeche'] : [STILMENUE]), 'vorschau', s.id);
  assert.deepStrictEqual([...imMenue.values()].filter((s) => ['mp4', 'jpg'].some((a) => !fs.existsSync(`${clip(s)}.${a}`))).map((s) => s.id), []);
  assert.deepStrictEqual(Object.keys(menue.mehrere).filter((s) => !STILE[s]), []);
});

for (const [k, stil] of stile.entries()) test(`${stil}: jedes lieferbare Produkt`, async () => {
  for (const id of da) for (const stimme of [true, false]) {
    const wo = `${stil} ${id} ${stimme ? 'mit' : 'ohne'} Stimme`, plan = await mache(stil, [id], 1 + (id + k) % 7, { stimme }), text = JSON.stringify(plan.cfg);
    assert.ok(text.length > 200, `${wo}: leerer Plan`);
    assert.ok(!/undefined|NaN|\[object|null,null/.test(text), `${wo}: ${(text.match(/.{40}(undefined|NaN|\[object|null,null).{20}/) || [])[0]}`);
    const vorlage = plan.vorlage.split('?')[0];
    assert.ok(fs.existsSync(stilDatei(vorlage, '/')), `${wo}: Vorlage fehlt`);
    if (vorlage.endsWith('/leinwand.html')) assert.ok(fs.existsSync(stilDatei(`/studio/leinwand/maler/${plan.cfg.maler || plan.cfg.stil}.js`, '/')), `${wo}: Maler fehlt`);
    for (const [, bild] of text.matchAll(/"(\/[^"]+\.(?:webp|jpe?g|png))"/g)) if (!bild.startsWith('/auftrag/')) assert.ok(fs.existsSync(stilDatei(bild, '/')), `${wo}: ${bild} fehlt`);
    assert.ok(plan.musik && plan.musik.stueck, `${wo}: Musik fehlt`);
    assert.strictEqual(plan.sprache.length > 0, stimme, `${wo}: Sprache`);
    const letzter = plan.sprache.at(-1), bis = letzter ? letzter.ab + letzter.satz.dauer : 0;
    if (plan.cfg.dauer) assert.ok(plan.cfg.dauer > 7 && plan.cfg.dauer < 48 && plan.cfg.dauer >= bis, `${wo}: Länge ${plan.cfg.dauer}, gesprochen bis ${bis}`);
    for (const e of plan.ereignisse || []) assert.ok(KLAENGE.includes(e.typ), `${wo}: Klang ${e.typ}`);
    // Preis und Hinweise im Beitrag müssen stimmen
    const { beitrag } = plan;
    assert.ok(beitrag.tags.includes('#werbung') && /Link im Profil|Den Link findest du im Profil/.test(beitrag.text), `${wo}: Beitrag`);
    assert.strictEqual(beitrag.ki, stimme, `${wo}: KI-Hinweis`);
    if (stil === 'wissen') assert.match(beitrag.text, /\n\nQuellen: .+ · /, `${wo}: Quellen`);
    if (plan.produkte.length === 1) { const p = liste.find((q) => q.id === plan.produkte[0]); assert.ok(beitrag.text.includes(`${p.price.toFixed(2).replace('.', ',')} €`), `${wo}: Preis im Beitrag`); }
    // Stile mit einem Produkt zeigen genau dieses, die anderen auf jeden Fall auch
    if (menue.mehrere[stil]) assert.ok(plan.produkte.includes(id), `${wo}: das gewählte Produkt fehlt`); else assert.deepStrictEqual(plan.produkte, [id], wo);
    assert.ok(plan.produkte.every((q) => da.includes(q)), `${wo}: nicht lieferbares Produkt`);
  }
});

test('Dieselbe Fassung ergibt denselben Film: Die Vorschau zeigt genau das, was später gerechnet wird', async () => {
  for (const stil of stile) assert.deepStrictEqual(await mache(stil, [92], 3), await mache(stil, [92], 3), stil);
});

test('Nie zweimal hintereinander dasselbe: Einstieg, Farbe oder Musik und das Drehbuch wechseln mit jedem Video', async () => {
  const text = (p) => p.texte.map((t) => t.text).join(' / '), farbe = (p) => p.vorlage + JSON.stringify([p.cfg.ton, p.cfg.farbe, p.cfg.hintergrund]);
  for (const stil of stile) for (const id of [92, 113, 63]) {
    let vor = await mache(stil, [id], 1);
    for (let n = 2; n <= 8; n++) {
      const p = await mache(stil, [id], n), wo = `${stil} ${id}, Fassung ${n - 1} und ${n}`;
      assert.notStrictEqual(JSON.stringify(p.cfg), JSON.stringify(vor.cfg), `${wo}: derselbe Film`);
      assert.notStrictEqual(text(p), text(vor), `${wo}: dieselben Texte`);
      assert.ok(farbe(p) !== farbe(vor) || p.stueck !== vor.stueck, `${wo}: dieselbe Farbe und Musik`);
      vor = p;
    }
  }
});

test('Gezogen wird wie aus einem gemischten Stapel: nichts zweimal nacheinander, und alles kommt dran', () => {
  for (let k = 2; k <= 9; k++) for (const name of ['a', 'spot:farbe', '92:haken']) {
    const l = Array.from({ length: 6 * k }, (_, n) => wechsel(n, k, name));
    assert.strictEqual(l[0], 0);
    assert.ok(l.every((x, n) => x >= 0 && x < k && x !== l[n - 1]), `${k} ${name}: ${l}`);
    assert.strictEqual(new Set(l.slice(0, k)).size, k);
  }
});

test('Eigene Texte stehen wirklich im Film oder werden gesprochen, auch wenn sie lang sind oder drei Zeilen haben', async () => {
  // Gesucht wird das letzte Wort: Es verschwindet zuerst, wenn eine Vorlage zu wenig Zeilen zeigt
  const texte = ['Hier lebt ein Zebra', 'Wer hat hier eigentlich schon wieder alle Lampen brennen lassen, du oder das Zebra', 'Oben\nMitte\nZebra'];
  for (const stil of stile) for (const [n, id] of [[1, 92], [2, 113]]) for (const stimme of [true, false]) {
    const plan = await mache(stil, [id], n, { stimme });
    assert.ok(plan.texte.length, `${stil}: kein einziger Text zum Ändern`);
    for (const { name } of plan.texte) for (const text of texte) {
      const p = await mache(stil, [id], n, { stimme, wunsch: { texte: { [name]: text } } }), alles = JSON.stringify(p.cfg) + p.sprache.map((s) => s.satz.text).join(' ');
      assert.ok(/zebra/i.test(alles), `${stil} ${name} (${stimme ? 'mit' : 'ohne'} Stimme): „${text}“ fehlt`);
      if (stil === 'ring') assert.ok(p.cfg.hook.some((z) => z.includes('O')), 'Ring-Spot: kein Platz für den Ring');
    }
  }
});

test('Eigene Texte: Lange Einzeiler brechen um, eigene Umbrüche bleiben, HTML kommt nicht durch', () => {
  assert.strictEqual(eigenerText('Papa sucht im Zelt den Lichtschalter'), 'Papa sucht im Zelt|den Lichtschalter');
  assert.deepStrictEqual(zweizeiler('Oben|in der Mitte|und unten'), ['Oben in der Mitte', 'und unten']);
  assert.strictEqual(eigenerText('Oben\nunten'), 'Oben|unten');
  assert.strictEqual(eigenerText('Oben\nunten', false), 'Oben unten');
  assert.ok(!/[<>]/.test(eigenerText('<img src=x onerror=alert(1)>')));
});

test('Wünsche gelten: Farbe, Musik, Tempo und Farbe des Produkts', async () => {
  const bunt = da.find((id) => farbenVon(liste.find((p) => p.id === id)).length > 1);
  for (const stil of stile) {
    const normal = await mache(stil, [bunt], 2), ohne = await mache(stil, [bunt], 2, { wunsch: { musik: 'ohne' } }), lofi = await mache(stil, [bunt], 2, { wunsch: { musik: 'lofi' } });
    assert.ok(ohne.musik === null && lofi.musik.stueck === 'lofi', `${stil}: Musik`);
    const blau = await mache(stil, [bunt], 2, { wunsch: { farbe: 'blau' } }), rot = await mache(stil, [bunt], 2, { wunsch: { farbe: 'rot' } }), bild = (p) => p.vorlage + JSON.stringify(p.cfg);
    assert.notStrictEqual(bild(blau), bild(rot), `${stil}: Farbe`);
    for (const id of normal.gefaerbt) for (const { nr } of farbenVon(liste.find((p) => p.id === id))) {
      const p = await mache(stil, normal.produkte.length > 1 ? normal.produkte : [bunt], 2, { wunsch: { produktfarbe: { [id]: nr } } });
      assert.ok(!p.produkte.includes(id) || JSON.stringify(p.cfg).includes(nr ? `/freisteller/${id}-${nr}.webp` : `/freisteller/${id}.webp`), `${stil} ${id}: Produktfarbe ${nr}`);
    }
  }
});

test('Das von Hand gebaute Original kommt nur, solange niemand etwas daran ändern will. Danach ist jeder Text änderbar', async () => {
  const originale = [['anleitung', 86], ['pixelspiel', 113]], texte = async (stil, id, wunsch) => (await mache(stil, [id], 1, { wunsch })).texte.map((t) => t.name);
  for (const [stil, id] of originale) {
    for (const wunsch of [{}, { musik: 'ohne' }, { farbe: 'original' }]) assert.deepStrictEqual(await texte(stil, id, wunsch), [], `${stil}: ${JSON.stringify(wunsch)}`);
    for (const wunsch of [{ aenderbar: true }, { freitext: 'mit Opa' }, { tempo: 'ruhig' }, { farbe: 'blau' }, { texte: { haken: 'Na so was' } }]) assert.ok((await texte(stil, id, wunsch)).includes('haken'), `${stil}: ${JSON.stringify(wunsch)}`);
  }
  for (const stil of stile) for (const id of da) if (!originale.some(([s, n]) => s === stil && n === id)) assert.ok((await texte(stil, id, {})).length, `${stil} ${id}: nichts zu ändern`);
});

test('Sperrt der Shop Produkte, läuft jeder Stil mit mehreren Produkten weiter und zeigt nur, was man kaufen kann', async () => {
  const z = wuerfel(5), nochNicht = [118, 119, 120], ausfaelle = [[], ...da.map((id) => [id]), ...Array.from({ length: 8 }, (_, n) => da.filter(() => z() < .1 + .02 * n))];
  let nr = 0;
  for (const zu of ausfaelle) {
    const kaufbar = da.filter((id) => !zu.includes(id)), stand = liste.map((p) => ({ ...p, inStock: p.inStock !== false && !zu.includes(p.id), fehltImShop: nochNicht.includes(p.id) }));
    for (const [stil, anzahl] of Object.entries(menue.mehrere)) for (const id of [null, ...kaufbar.filter((_, n) => (n + nr) % 5 === 0)]) {
      const produkte = id ? [id, ...(nr % 3 ? [] : kaufbar.filter((q) => q !== id).slice(nr % 20, nr % 20 + anzahl - 1))] : [], wo = `${stil} ${produkte}, gesperrt ${zu}`;
      const plan = await mache(stil, produkte, 1 + nr++ % 6, { liste: stand }).catch((f) => assert.fail(`${wo}: ${f.message}`));
      const gezeigt = plan.produkte.length ? plan.produkte : zu.length < 2 ? [...JSON.stringify(plan.cfg).matchAll(/"produkt":(\d+)/g)].map((t) => Number(t[1])) : [];
      assert.deepStrictEqual(gezeigt.filter((q) => !produkte.includes(q) && (!kaufbar.includes(q) || nochNicht.includes(q))), [], `${wo}: zeigt, was man nicht kaufen kann`);
      if (plan.produkte.length) assert.ok(produkte.every((q) => gezeigt.includes(q)), `${wo}: ein gewähltes Produkt fehlt`);
      assert.strictEqual(new Set(plan.produkte).size, plan.produkte.length, `${wo}: ein Produkt doppelt`);
      assert.ok(!/undefined|NaN|null,null/.test(JSON.stringify(plan.cfg)), `${wo}: Lücke im Plan`);
    }
  }
});

test('Produktauswahl: Jedes Produkt im Menü hat in jeder Farbe ein kleines Bild', () => {
  const bild = (id, nr) => path.join(__dirname, '..', 'app', 'oberflaeche', 'produkte', 'klein', `${id}${nr ? `-${nr}` : ''}.webp`);
  assert.deepStrictEqual(liste.filter((p) => inhalte[p.id]).flatMap((p) => [{ nr: 0 }, ...farbenVon(p)].map(({ nr }) => bild(p.id, nr))).filter((d) => !fs.existsSync(d)), []);
});
