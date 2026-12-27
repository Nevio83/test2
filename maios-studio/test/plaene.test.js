// Jeder Stil muss für jedes Produkt, das man im Menü dafür antippen kann, einen vollständigen Drehplan liefern, mit und ohne Stimme.

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { plane, STILE } = require('../app/stile/plan.js');
const { stilDatei, STILMENUE } = require('../app/kern/pfade.js');
const { KLAENGE } = require('../app/kern/ton.js');
const inhalte = require('../app/stile/inhalte.js');
const menue = require('../app/stile/menue.js');
const { wuerfel } = require('../app/stile/hilfen.js');

const liste = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'products.json'), 'utf8'));
const da = liste.filter((p) => inhalte[p.id] && p.inStock !== false).map((p) => p.id);
global.window = {};
require(path.join(STILMENUE, 'stile.js')); require(path.join(STILMENUE, 'neue-stile.js'));
const imMenue = new Map([...window.STILE, ...window.NEUE].map((s) => [s.id, s]));
const erlaubt = (stil) => {
  const p = menue.passt[stil] || imMenue.get(stil).passt;
  return p === 'marke' ? [[]] : p === 'mehrere' ? (menue.nur[stil] || da).filter((id) => da.includes(id)).map((id) => [id]) : p === 'alle' ? da.map((id) => [id]) : p.filter((id) => da.includes(id)).map((id) => [id]);
};
const sage = async (text) => ({ text, ton: null, rate: 44100, dauer: .28 + text.length * .062 });

test('Die App kennt nur Stile aus dem Stil-Menü', () => {
  assert.deepStrictEqual(Object.keys(STILE).filter((s) => !imMenue.has(s)), []);
});

test('Alle Stile aus dem Stil-Menü laufen, und jeder hat einen eigenen Clip', () => {
  assert.deepStrictEqual([...imMenue.keys()].filter((s) => !STILE[s]), []);
  const clip = (s) => path.join(...(window.NEUE.includes(s) ? [__dirname, '..', 'app', 'oberflaeche'] : [STILMENUE]), 'vorschau', s.id);
  assert.deepStrictEqual([...imMenue.values()].filter((s) => ['mp4', 'jpg'].some((a) => !fs.existsSync(`${clip(s)}.${a}`))).map((s) => s.id), []);
});

for (const stil of Object.keys(STILE)) test(`${stil}: ${erlaubt(stil).length} Produkte`, async () => {
  for (const produkte of erlaubt(stil)) for (const stimme of [true, false]) {
    const saat = 1 + (produkte[0] || 0) % 4, wo = `${stil} ${produkte} ${stimme ? 'mit' : 'ohne'} Stimme`;
    const plan = await plane({ stil, produkte, saat, stimme, sage: stimme ? sage : async () => null, liste, seite: async () => '/auftrag/seite.png' });
    const text = JSON.stringify(plan.cfg);
    assert.ok(text.length > 200, `${wo}: leerer Plan`);
    assert.ok(!/undefined|NaN|\[object|null,null/.test(text), `${wo}: ${(text.match(/.{40}(undefined|NaN|\[object|null,null).{20}/) || [])[0]}`);
    assert.ok(fs.existsSync(stilDatei(plan.vorlage, '/')), `${wo}: Vorlage fehlt`);
    if (plan.vorlage.endsWith('/leinwand.html')) assert.ok(fs.existsSync(stilDatei(`/studio/leinwand/maler/${plan.cfg.maler || plan.cfg.stil}.js`, '/')), `${wo}: Maler fehlt`);
    assert.ok(plan.musik && plan.musik.stueck, `${wo}: Musik fehlt`);
    assert.strictEqual(plan.sprache.length > 0, stimme || false, `${wo}: Sprache`);
    const letzter = plan.sprache.at(-1), bis = letzter ? letzter.ab + letzter.satz.dauer : 0;
    if (plan.cfg.dauer) assert.ok(plan.cfg.dauer > 7 && plan.cfg.dauer < 48 && plan.cfg.dauer >= bis, `${wo}: Länge ${plan.cfg.dauer}, gesprochen bis ${bis}`);
    for (const e of plan.ereignisse || []) assert.ok(KLAENGE.includes(e.typ), `${wo}: Klang ${e.typ}`);
    // Preis und Hinweise im Beitrag müssen stimmen
    const { beitrag } = plan;
    assert.ok(beitrag.tags.includes('#werbung') && /Link im Profil|Den Link findest du im Profil/.test(beitrag.text), `${wo}: Beitrag`);
    assert.strictEqual(beitrag.ki, stimme || false, `${wo}: KI-Hinweis`);
    if (plan.produkte.length === 1) { const p = liste.find((q) => q.id === plan.produkte[0]); assert.ok(beitrag.text.includes(`${p.price.toFixed(2).replace('.', ',')} €`), `${wo}: Preis im Beitrag`); }
    assert.ok(plan.produkte.every((id) => da.includes(id)), `${wo}: nicht lieferbares Produkt`);
  }
});

test('Sperrt der Shop Produkte, läuft jeder Stil mit mehreren Produkten weiter und zeigt nur, was man kaufen kann', async () => {
  const mehrere = Object.keys(STILE).filter((s) => ['mehrere', 'marke'].includes(menue.passt[s] || imMenue.get(s).passt)), z = wuerfel(5), nochNicht = [118, 119, 120];
  const ausfaelle = [[], ...da.map((id) => [id]), ...Array.from({ length: 8 }, (_, n) => da.filter(() => z() < .1 + .02 * n))];
  let saat = 0;
  for (const zu of ausfaelle) {
    const kaufbar = da.filter((id) => !zu.includes(id)), stand = liste.map((p) => ({ ...p, inStock: p.inStock !== false && !zu.includes(p.id), fehltImShop: nochNicht.includes(p.id) }));
    for (const stil of mehrere) for (const produkte of erlaubt(stil).filter((l) => l.every((id) => kaufbar.includes(id)))) {
      const wo = `${stil} ${produkte}, gesperrt ${zu}`, plan = await plane({ stil, produkte, saat: 1 + saat++ % 6, stimme: false, sage: async () => null, liste: stand, seite: async () => '/auftrag/seite.png' }).catch((f) => assert.fail(`${wo}: ${f.message}`));
      const gezeigt = plan.produkte.length ? plan.produkte : zu.length < 2 ? [...JSON.stringify(plan.cfg).matchAll(/"produkt":(\d+)/g)].map((t) => Number(t[1])) : [];
      assert.deepStrictEqual(gezeigt.filter((id) => !produkte.includes(id) && (!kaufbar.includes(id) || nochNicht.includes(id))), [], `${wo}: zeigt, was man nicht kaufen kann`);
      assert.ok(produkte.every((id) => gezeigt.includes(id)), `${wo}: das angetippte Produkt fehlt`);
      assert.strictEqual(new Set(plan.produkte).size, plan.produkte.length, `${wo}: ein Produkt doppelt`);
      assert.ok(!/undefined|NaN|null,null/.test(JSON.stringify(plan.cfg)), `${wo}: Lücke im Plan`);
    }
  }
});
