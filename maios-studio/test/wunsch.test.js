// Das Wunschfeld: Was die App selbst einstellt, was als Geschichte an den Texthelfer geht, und was von außen gar nicht erst hineinkommt.

const test = require('node:test');
const assert = require('node:assert/strict');
const { verstehe } = require('../app/stile/stichworte.js');
const { saeubere, LANG } = require('../app/stile/wunsch.js');
const { musik } = require('../app/stile/menue.js');

const kocher = require('../../products.json').find((p) => p.id === 92);
const lies = (text) => { const { wunsch, rest, ...mehr } = verstehe(text, [kocher], musik); return [{ ...wunsch, ...('stimme' in mehr ? { stimme: mehr.stimme } : {}) }, rest]; };

test('Einstellungen werden verstanden, und für den Texthelfer bleibt nichts übrig', () => {
  for (const [text, soll] of [
    ['Ruhiger, in Blau und mit Klavier, ohne Stimme', { tempo: 'ruhig', farbe: 'blau', musik: 'stummfilm', stimme: '' }],
    ['kannst du das Video schneller machen', { tempo: 'flott' }], ['Nicht so schnell bitte', { tempo: 'ruhig' }], ['viel zu langsam', { tempo: 'flott' }], ['mit weniger Tempo', { tempo: 'ruhig' }],
    ['es soll in Blau sein', { farbe: 'blau' }], ['roter Hintergrund und flotte Musik', { farbe: 'rot', tempo: 'flott' }], ['in Grün und Gold', { farbe: 'gruen' }], ['in Rosa oder Rot', { farbe: 'rosa' }], ['bloß kein Rot', {}], ['in den Originalfarben', { farbe: 'original' }],
    ['rosa Wasserkocher', { produktfarbe: { 92: 1 } }], ['Wasserkocher in Creme', { produktfarbe: { 92: 0 } }], ['alles in Rosa', { farbe: 'rosa' }],
    ['ohne Musik', { musik: 'ohne' }], ['Gitarre', { musik: 'ruhig' }], ['ruhige Musik', { musik: 'ruhig' }], ['tiefe Männerstimme', { stimme: 'mann-tief' }], ['von einer Frau gesprochen', { stimme: 'frau' }], ['ohne Geräusche', { geraeusche: false }],
    ['Einstieg: „Wer hat Durst?“', { texte: { haken: 'Wer hat Durst?' } }], ['bitte', {}], ['', {}]
  ]) assert.deepEqual(lies(text), [soll, ''], text);
});

test('Was zur Geschichte gehört, bleibt Wort für Wort stehen', () => {
  for (const text of ['Ein Video über mein rotes Auto', 'Mein Bruder ist immer zu schnell', 'Das Baby schläft endlich ruhig', 'Goldene Hochzeit von Oma und Opa', 'Papa spielt Gitarre', 'Der Erzähler ist mein Opa', 'In blauen Socken durch den Schnee', 'Rotwein auf dem Teppich', 'mach es lustiger']) assert.deepEqual(lies(text), [{}, text]);
});

test('Beides in einem Satz wird getrennt', () => {
  assert.deepEqual(lies('Ruhiger, in Blau, und es soll um den ersten Kaffee am Morgen gehen'), [{ tempo: 'ruhig', farbe: 'blau' }, 'es soll um den ersten Kaffee am Morgen gehen']);
  assert.deepEqual(lies('Ein ruhiges Video über den ersten Kaffee, bitte ohne Stimme'), [{ tempo: 'ruhig', stimme: '' }, 'Ein Video über den ersten Kaffee']);
  assert.deepEqual(lies('Ein Video über mein rotes Auto in Blau'), [{ farbe: 'blau' }, 'Ein Video über mein rotes Auto']);
  assert.deepEqual(lies('Oma liebt den rosa Wasserkocher'), [{ produktfarbe: { 92: 1 } }, 'Oma liebt den rosa Wasserkocher']);
  assert.deepEqual(lies('Papa sucht den Schlüssel. Bitte flott'), [{ tempo: 'flott' }, 'Papa sucht den Schlüssel']);
});

test('Gespeicherte und eingegebene Wünsche: Nur Bekanntes kommt durch', () => {
  assert.deepEqual(saeubere({ texte: { haken: ' Hallo\u0007  du ', 'x y': 'nein', sagt1: '', akte12: 'nein' }, farbe: 'kariert', musik: 'lofi', tempo: 'rasend', geraeusche: 0, produktfarbe: { 92: '1', x: 2, 93: -1 }, freitext: ' in Blau ', mehr: 1 }), { texte: { haken: 'Hallo du' }, musik: 'lofi', produktfarbe: { 92: 1 }, freitext: 'in Blau' });
  assert.equal(saeubere({ texte: { haken: 'a'.repeat(999) } }).texte.haken.length, LANG);
  assert.equal(saeubere({ texte: { haken: 'Oben\nunten' } }).texte.haken, 'Oben\nunten');
  for (const leer of [null, undefined, 'x', 7, [], { texte: 'x', produktfarbe: [] }]) assert.deepEqual(saeubere(leer), {});
  assert.deepEqual(saeubere({ farbe: 'constructor', musik: '__proto__', aenderbar: 1 }), {});
});
