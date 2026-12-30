'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const { REPO, kleinerShop, werkstattMit } = require('./hilfe');
const { Projekt } = require('../kern/projekt');
const { cssRegeln, regelnZu, zusatzHinweis } = require('../kern/stellen');

const ruf = (name, args) => ({ aufrufe: [{ name, args }] });

test('der CSS-Leser nennt die Zeile, in der die Regel wirklich steht', () => {
  const css = fs.readFileSync(`${REPO}/marke.css`, 'utf8'), z = css.split('\n'), l = cssRegeln(css);
  assert.ok(l.length > 200);
  for (const r of l) assert.ok(z[r.zeile - 1].includes(r.wahl.split(/[\s,>:]/)[0]), `Zeile ${r.zeile}: ${r.wahl}`);
  const [r] = cssRegeln('/* { */\n@media (max-width: 9px) {\n  .a > b {\n    content: "}";\n    color: red;\n  }\n}\n');
  assert.deepEqual([r.zeile, r.bis, r.wahl, r.um], [3, 6, '.a > b', ['@media (max-width: 9px)']]);
});

test('Alltagssätze führen zur richtigen Regel', async () => {
  const p = new Projekt(REPO);
  for (const [satz, wahl] of [['Mach die Knöpfe auf den Produktkarten höher', /m-karte-knoepfe/], ['Die Preise auf den Produktkarten sollen größer sein', /preis/], ['Der Fuß der Seite soll heller sein', /fuss/]]) {
    const l = await regelnZu(satz, p, 5); assert.ok(l.slice(0, 3).some((r) => wahl.test(r.wahl)), `${satz}: ${l.map((r) => r.wahl).join(' | ')}`);
  }
  // Hier muss gleich die erste stimmen: Gemini nahm am 29.12.2026 statt .m-karte-name die Karten unter „Kürzlich angesehen“.
  for (const [satz, wahl] of [['Mach die Produktnamen auf den Karten größer', '.m-karte-name'], ['Kürzlich angesehen: die Karten kleiner', '.recent-card'], ['Der Kaufknopf auf der Produktseite soll höher sein', '#cartBtn'], ['Mach den Preis auf der Produktseite größer', '.pp-price-current'], ['Mach den Hintergrund heller', ':root'], ['Die Schrift insgesamt größer', 'body']]) { const [r] = await regelnZu(satz, p, 5); assert.ok(r && r.wahl.includes(wahl), `${satz}: ${r && r.wahl}`); }
  assert.deepEqual(await regelnZu('Die Schrift auf der Versandseite ist zu klein', p, 5), [], 'lieber nichts als eine Regel für alle Seiten');
  // „links“ ist keine Verknüpfung
  assert.ok(!(await regelnZu('Schieb den Preis nach links', p, 3)).some((r) => /link/.test(r.wahl)));
});

test('Wünsche fürs Handy bekommen die fertige Zeile dazu, andere nicht', async () => {
  const p = new Projekt(REPO), [r] = await regelnZu('Knöpfe auf den Produktkarten am Handy 48 Pixel hoch', p, 1);
  const h = await zusatzHinweis('Knöpfe auf den Produktkarten am Handy 48 Pixel hoch', p, r);
  assert.match(h, /insert_lines/); assert.match(h, /after_line \d+/); assert.match(h, /not in the file yet/); assert.match(h, /@media \(max-width: 899\.98px\)/);
  assert.equal(await zusatzHinweis('Knöpfe auf den Produktkarten 48 Pixel hoch', p, r), null);
});

test('nur auf der Startseite heißt: eine neue Regel in ihrem eigenen Blatt, nicht in dem für alle', async () => {
  const p = new Projekt(REPO), h = async (s) => { const [r] = await regelnZu(s, p, 1); return { r, h: await zusatzHinweis(s, p, r) }; }, zeilen = (n) => p.leseGanz(n).text.trimEnd().split('\n').length;
  const a = await h('Mach die Produktnamen auf den Karten der Startseite größer'); assert.equal(a.r.datei, 'marke.css'); assert.match(a.h, new RegExp(`path "startseite\\.css" and after_line ${zeilen('startseite.css')}\\b`)); assert.match(a.h, /: \.m-karte-name \{ PROPERTY: VALUE; \}$/); assert.doesNotMatch(a.h, /@media/);
  assert.match((await h('Mach die Produktnamen auf den Karten der Startseite am Handy größer')).h, /on phones and on that page[\s\S]*path "startseite\.css"[\s\S]*@media \(max-width: 899\.98px\) \{ \.m-karte-name/);
  for (const s of ['Mach die Produktnamen auf den Karten größer', 'Mach die Produktnamen auf den Karten der Startseite und der Produktseite größer']) assert.equal((await h(s)).h, null, s);
});

test('Stylesheets, die keine Seite lädt, werden erkannt und nicht geändert', async () => {
  const shop = kleinerShop({ 'styles.css': '.m-karte-knoepfe > * { min-height: 40px; }\n' });
  assert.deepEqual([...await new Projekt(shop).totes()], [['styles.css', 'blatt']]);
  // Gemma, 28.12.2026: änderte die alte styles.css, zu sehen war nichts.
  const x = await werkstattMit([ruf('edit_file', { path: 'styles.css', old_text: '40px', new_text: '48px' }), { text: 'Das konnte ich nicht ändern, die Datei wird nicht benutzt.' }], { shop });
  const s = await x.mach('Mach die Knöpfe höher.'); assert.equal(s.schritte[0].status, 'fehler'); assert.match(x.lies('styles.css'), /40px/);
});

test('Seiten von Produkten, die es nicht mehr gibt, stehen in der Suche hinten und heißen alt', async () => {
  const seite = (n) => `<html lang="de"><body><h1>${n}</h1><p>Akku mit 2000 mAh</p></body></html>\n`, shop = kleinerShop({ 'produkte/akku-reinigungsbuerste.html': seite('Akku-Reinigungsbürste'), 'produkte/a-luftbefeuchter.html': seite('Luftbefeuchter') });
  assert.deepEqual([...await new Projekt(shop).totes()], [['produkte/a-luftbefeuchter.html', 'seite']]);
  const x = await werkstattMit([ruf('search', { query: '<h1>' }), ruf('read_file', { path: 'produkte/a-luftbefeuchter.html' }), { text: 'Fertig.' }], { shop }); await x.mach({ text: 'Welche Seiten gibt es?', modus: 'fragen' });
  const gesagt = x.m.gesehen.map((r) => r.messages.filter((n) => n.role === 'tool').map((n) => n.content)).at(-1); assert.match(gesagt[0], /a-luftbefeuchter\.html \(old, this product is no longer in products\.json\)/); assert.ok(gesagt[0].indexOf('akku-reinigungsbuerste.html') < gesagt[0].indexOf('a-luftbefeuchter.html')); assert.match(gesagt[1], /OLD FILE: this product/);
});

test('insert_lines fügt nach der Zeile ein, prüft und lässt sich zurücknehmen', async () => {
  const x = await werkstattMit([ruf('insert_lines', { path: 'marke.css', after_line: 4, text: '@media (max-width: 899.98px) { .m-karte-knoepfe > * { min-height: 48px; } }' }), { text: 'Am Handy sind die Knöpfe jetzt 48 Pixel hoch.' }]);
  const vorher = x.lies('marke.css'), r = await x.mach('Knöpfe am Handy 48 Pixel hoch.');
  assert.equal(x.lies('marke.css').split('\n')[4], '@media (max-width: 899.98px) { .m-karte-knoepfe > * { min-height: 48px; } }');
  assert.deepEqual([r.geaendert[0].plus, r.geaendert[0].minus], [1, 0]); assert.equal(r.schritte[0].datei, 'marke.css');
  await x.w.rufe('zurueck', { id: r.id }); assert.equal(x.lies('marke.css'), vorher);
  const y = await werkstattMit([ruf('insert_lines', { path: 'marke.css', after_line: 900, text: 'x' }), { text: 'Das ging nicht.' }]);
  assert.equal((await y.mach('Füge etwas ein.')).schritte[0].status, 'fehler');
});
