/**
 * Was die Besuchsmessung (view-tracker.js) im Browser liegen lässt.
 *
 * Die Datenschutzerklärung verspricht bei „Nur notwendige“ eine Messung je Besuch. Bleibt trotzdem etwas dauerhaft
 * gespeichert, sieht man das nirgends im Shop. So war es mit der Kennung aus Werbelinks (?utm_campaign=…).
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const lies = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const speicher = (inhalt = {}) => ({
  inhalt,
  getItem: (k) => inhalt[k] ?? null,
  setItem: (k, v) => { inhalt[k] = v; },
  removeItem: (k) => { delete inhalt[k]; }
});

/** Ein Seitenaufruf mit der gewählten Zustimmung; liefert, was danach dauerhaft und was nur für den Besuch gespeichert ist. */
function besuch(quelle, stufe, { adresse = '?utm_campaign=mkt_42', vorher = {} } = {}) {
  const dauerhaft = speicher({ ...vorher });
  const jeBesuch = speicher();
  const document = { readyState: 'complete', referrer: '', visibilityState: 'visible', addEventListener() {} };
  const window = { MaiosConsent: { level: () => stufe, isReturning: () => false }, addEventListener() {} };
  new Function('window', 'document', 'location', 'navigator', 'localStorage', 'sessionStorage', 'setTimeout', quelle)(
    window, document, { pathname: '/', search: adresse }, { userAgent: '', sendBeacon: () => true }, dauerhaft, jeBesuch, (f) => f());
  return { dauerhaft: dauerhaft.inhalt, jeBesuch: jeBesuch.inhalt };
}

const tracker = lies('view-tracker.js');

test('„Nur notwendige“: nichts bleibt dauerhaft liegen, die Kennung gilt für diesen Besuch', () => {
  const { dauerhaft, jeBesuch } = besuch(tracker, 'essential');
  assert.deepStrictEqual(dauerhaft, {});
  assert.strictEqual(jeBesuch.mkt_campaign, 'mkt_42');
  // Eine Kennung von früher verschwindet, auch wenn der neue Aufruf keine mitbringt
  assert.deepStrictEqual(besuch(tracker, 'essential', { adresse: '', vorher: { mkt_campaign: 'mkt_7' } }).dauerhaft, {});
});

test('„Alle akzeptieren“: die Kennung übersteht den Besuch', () => {
  assert.strictEqual(besuch(tracker, 'all').dauerhaft.mkt_campaign, 'mkt_42');
  assert.strictEqual(besuch(tracker, 'all', { adresse: '', vorher: { mkt_campaign: 'mkt_7' } }).dauerhaft.mkt_campaign, 'mkt_7');
});

test('GEGENPROBE: Die alte Fassung speicherte die Kennung auch bei „Nur notwendige“ dauerhaft', () => {
  const alt = tracker.replace("(level === 'all' ? localStorage : sessionStorage).setItem('mkt_campaign'", "localStorage.setItem('mkt_campaign'");
  assert.notStrictEqual(alt, tracker);
  assert.strictEqual(besuch(alt, 'essential').dauerhaft.mkt_campaign, 'mkt_42');
});

test('Die Kasse findet die Kennung an beiden Stellen, die des aktuellen Besuchs zuerst', () => {
  const treffer = /utm_campaign: (\(function \(\) \{[\s\S]*?\}\)\(\))/.exec(lies('cart.js'));
  assert.ok(treffer, 'cart.js schickt die Kennung nicht mehr mit');
  const kennung = (a, b) => new Function('sessionStorage', 'localStorage', 'return ' + treffer[1])(speicher(a), speicher(b));
  assert.strictEqual(kennung({ mkt_campaign: 'neu' }, { mkt_campaign: 'alt' }), 'neu');
  assert.strictEqual(kennung({}, { mkt_campaign: 'alt' }), 'alt');
  assert.strictEqual(kennung({}, {}), null);
});
