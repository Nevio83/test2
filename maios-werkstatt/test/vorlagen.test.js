'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { VORLAGEN, GRUPPEN, karten, fehlt, feld } = require('../kern/vorlagen');
const { pruefeText, verberge } = require('../kern/fakten');
const { PRODUKTE, werkstattMit } = require('./hilfe');

test('jede Karte ist vollständig', () => {
  const ids = new Set();
  for (const v of VORLAGEN) {
    assert.ok(!ids.has(v.id)); ids.add(v.id); assert.ok(GRUPPEN.some(([g]) => g === v.gruppe), v.id); assert.ok(v.titel && v.kurz && v.symbol, v.id); assert.ok(['agent', 'text'].includes(v.art)); assert.equal(typeof v.baue, 'function');
    if (v.art === 'text') { assert.equal(typeof v.nach, 'function', v.id); assert.ok(['werbung', 'kunde', 'frei'].includes(v.pruefung), v.id); } else assert.ok(['machen', 'fragen'].includes(v.modus), v.id);
    for (const f of v.felder) assert.ok(f.id && f.name && ['text', 'lang', 'produkt', 'produkte', 'wahl'].includes(f.art), `${v.id}.${f.id}`);
    const p = v.felder.find((f) => f.pflicht); if (p) assert.match(fehlt(v, {}), /fehlt noch/, v.id);
  }
  assert.doesNotThrow(() => JSON.stringify(karten()));
});
test('in anderen Projekten fehlt, was nur zum Shop passt, und nichts spricht dort vom Shop', () => {
  for (const k of karten()) {
    for (const n of Object.keys(k.anders || {})) assert.ok(['titel', 'kurz'].includes(n) || k.felder.some((f) => f.id === n), `${k.id}: ${n} gibt es nicht`);
    const a = k.anders || {}, text = [a.titel || k.titel, a.kurz || k.kurz, ...k.felder.flatMap((f) => [f.name, a[f.id] || f.platzhalter])].join(' ');
    if (!k.nurMaios) assert.doesNotMatch(text, /Shop|Produkt|Warenkorb|Wunschliste|Versand|TikTok|Kunde/, k.id); else assert.ok(!k.anders, k.id);
  }
  assert.deepEqual(GRUPPEN.filter(([g]) => karten().some((k) => k.gruppe === g && !k.nurMaios)).map((g) => g[2] || g[1]), ['Programmieren', 'Texte schreiben', 'Fragen']);
});
test('liest die Antwort auch mit Fettschrift und verrutschten Zeichen', () => {
  assert.equal(feld('**NUTZEN:** Kein Kabel.\nFRAGE: a?', 'NUTZEN'), 'Kein Kabel.'); assert.equal(feld('HOOKS:\n1. a\n2. b\n\nSUCHE: c', 'HOOKS'), '1. a\n2. b');
});

const P = PRODUKTE.find((p) => p.id === 65);
test('findet erfundene Zahlen, falsche Preise und verbotene Versprechen', () => {
  const f = (t) => pruefeText(t, { produkte: [P], art: 'werbung' }).map((x) => x.was);
  assert.equal(f('Lädt mit 15 Watt. Kostet 18,99 €, versandkostenfrei in Deutschland. USB-C-Kabel dabei.').length, 0);
  for (const t of ['Lädt mit 20 Watt.', 'Kostet nur 17,99 €.', 'Statt 39,99 € jetzt 18,99 €.', 'Nur noch wenige da!', 'Unser Bestseller.', 'Hält garantiert ewig.', 'Schon 2.400 zufriedene Kunden.']) assert.ok(f(t).length, t);
});
test('Namen, Adressen und Nummern der Kunden bleiben verborgen und kommen zurück', () => {
  const t = 'Hallo, ich bin Petra Schulze. Bestellung MAIOS-4711-DE ist nicht da.\nMail: petra.schulze@example.de, Tel. 0171 2345678\nLindenstraße 12, 80331 München\nViele Grüße\nPetra Schulze', v = verberge(t);
  for (const x of ['Schulze', 'petra.schulze@', '2345678', 'Lindenstraße', '80331', '4711']) assert.ok(!v.text.includes(x), x);
  assert.equal(v.zurueck(v.text), t);
});

const TIKTOK = 'HOOKS:\n1. Kabel weg, Handy lädt\n2. Achte auf den Ring\n3. Schon wieder kein Kabel?\n4. 15 Watt ohne Kabel\n5. Praktisch, aber ohne Netzteil\nSUCHE: kabelloses ladepad schreibtisch\nNUTZEN: Auflegen, laden, fertig.\nFRAGE: Kabel oder kabellos?\nTAGS: ladepad, schreibtisch, handy';
test('TikTok-Paket: Preis und #werbung setzt das Programm ein, gebrauchte Hooks kommen nicht wieder', async () => {
  const x = await werkstattMit([{ text: TIKTOK }]), r = await x.mach({ vorlage: 'tiktok', werte: { produkt: 65 } });
  assert.equal(r.status, 'fertig'); assert.match(r.texte, /18,99 €, versandkostenfrei in Deutschland/); assert.match(r.texte, /#werbung #ladepad/); assert.equal(r.schritte.at(-1).kurz, 'in Ordnung'); assert.equal(x.m.gesehen[0].tools, undefined);
  await x.mach({ vorlage: 'tiktok', werte: { produkt: 65 } }); assert.match(x.m.gesehen[1].messages.at(-1).content, /Kabel weg, Handy lädt/);
});
test('eine erfundene Angabe geht zurück ans Modell', async () => {
  const x = await werkstattMit([{ text: TIKTOK.replace('15 Watt', '30 Watt') }, { text: TIKTOK }]), r = await x.mach({ vorlage: 'tiktok', werte: { produkt: 65 } });
  assert.equal(r.anfragen, 2); assert.match(x.m.gesehen[1].messages.at(-1).content, /30 Watt/); assert.ok(!/30 Watt/.test(r.texte));
});
test('Kundennachrichten gehen nicht an Anbieter, die mitlesen', async () => {
  const x = await werkstattMit([{ text: 'Hallo [NAME], …' }]), r = await x.mach({ vorlage: 'kunde', werte: { nachricht: 'Wo ist mein Paket? Petra Schulze' } });
  assert.equal(r.status, 'fehler'); assert.equal(r.fehler.art, 'vertraulich'); assert.equal(x.m.gesehen.length, 0);
});
test('Karten ohne Pflichtangabe starten nicht', async () => {
  const x = await werkstattMit([{ text: 'x' }]); await assert.rejects(x.w.rufe('sende', { vorlage: 'tiktok', werte: {} }), /Produkt/); await assert.rejects(x.w.rufe('sende', { vorlage: 'produkttext', werte: {} }), /Wähl ein Produkt/); await assert.rejects(x.w.rufe('sende', { text: '  ' }), /Schreib zuerst/);
});
