'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const pfad = require('path');
const { execFileSync } = require('child_process');
const { werkstattMit, falschesModell, kleinerShop, tresorAus, ordner, danach } = require('./hilfe');
const { Werkstatt, BEFEHLE } = require('../kern/werkstatt');

const AENDERE = [{ aufrufe: [{ name: 'read_file', args: { path: 'marke.css' } }] }, { aufrufe: [{ name: 'edit_file', args: { path: 'marke.css', old_text: 'min-height: 44px', new_text: 'min-height: 48px' } }] }, { text: 'Die Knöpfe sind jetzt 48 Pixel hoch.' }];

test('findet den Shop-Ordner von selbst und beschreibt alles, was die Oberfläche braucht', async () => {
  const x = await werkstattMit([{ text: 'x' }]), s = await x.w.rufe('stand');
  assert.equal(s.projekt.istMaios, true); assert.equal(s.version, 'test'); assert.equal(s.karten.length, 12); assert.equal(s.gruppen.length, 3); assert.deepEqual(s.auftraege, []); assert.equal(s.einstellungen.quelle, 'auto'); assert.doesNotThrow(() => JSON.stringify(s));
  await assert.rejects(x.w.rufe('gibtsnicht'), /Gibt es nicht/); await assert.rejects(x.w.rufe('constructor'), /Gibt es nicht/);
  const p = await x.w.rufe('produkte', { frage: 'lampe' }); assert.equal(p[0].preis, '24,99 €'); assert.equal(p[0].lieferbar, false);
});
test('ein Auftrag steht in der Liste, ist nach dem Neustart noch da und lässt sich zurücknehmen', async () => {
  const x = await werkstattMit(AENDERE), r = await x.mach('Mach die Knöpfe höher'); assert.match(x.lies('marke.css'), /48px/);
  const [z] = await x.w.rufe('auftraege'); assert.deepEqual([z.id, z.status, z.plus, z.minus, z.dateien], [r.id, 'fertig', 1, 1, 1]); await x.w.beende();
  const n = new Werkstatt({ daten: x.daten, tresor: tresorAus({}), projektVorschlaege: [x.shop] }); danach(() => n.beende());
  const a = await n.rufe('auftrag', { id: r.id }); assert.equal(a.ansicht.length, 2); assert.equal(a.aenderungen[0].datei, 'marke.css'); assert.match((await n.rufe('vorher', { id: r.id, datei: 'marke.css' })).text, /44px/);
  const d = await n.rufe('aenderungen', { id: r.id }); assert.equal(d[0].bloecke.length, 1); assert.deepEqual(await n.rufe('zurueck', { id: r.id, datei: 'marke.css', block: 0 }), ['marke.css']); assert.match(x.lies('marke.css'), /44px/); assert.deepEqual((await n.rufe('auftrag', { id: r.id })).aenderungen, []);
  await n.rufe('loesche', { id: r.id }); await assert.rejects(n.rufe('auftrag', { id: r.id }), /gibt es nicht mehr/); await assert.rejects(n.rufe('auftrag', { id: '../../x' }), /Unbekannter/);
});
test('Zurückgenommenes lässt sich wiederherstellen, solange niemand sonst die Datei anfasst', async () => {
  const x = await werkstattMit([{ aufrufe: [{ name: 'edit_file', args: { path: 'marke.css', old_text: 'min-height: 44px', new_text: 'min-height: 48px' } }, { name: 'write_file', args: { path: 'infos/neu.html', content: '<p>Neu</p>\n' } }] }, { text: 'Fertig.' }]), vorher = x.lies('marke.css'), r = await x.mach('Knöpfe höher, neue Seite'), nachher = x.lies('marke.css'), stand = async () => (await x.w.rufe('auftrag', { id: r.id })).zurueck;
  assert.notEqual(nachher, vorher); assert.deepEqual(await stand(), []);
  assert.deepEqual((await x.w.rufe('zurueck', { id: r.id })).sort(), ['infos/neu.html', 'marke.css']); assert.equal(x.lies('marke.css'), vorher); assert.ok(!fs.existsSync(pfad.join(x.shop, 'infos', 'neu.html'))); assert.deepEqual((await stand()).sort(), ['infos/neu.html', 'marke.css']);
  await x.w.rufe('stelleHer', { id: r.id }); assert.equal(x.lies('marke.css'), nachher); assert.equal(x.lies('infos/neu.html'), '<p>Neu</p>\n'); assert.deepEqual(await stand(), []);
  // Nur eine Datei, und danach ändert jemand sie von Hand: Das darf Wiederherstellen nicht überschreiben.
  await x.w.rufe('zurueck', { id: r.id, datei: 'marke.css' }); assert.deepEqual(await stand(), ['marke.css']); fs.writeFileSync(pfad.join(x.shop, 'marke.css'), `${vorher}/* von Hand */\n`); assert.deepEqual(await stand(), []);
  assert.deepEqual(await x.w.rufe('stelleHer', { id: r.id }), []); assert.match(x.lies('marke.css'), /von Hand/);
});
test('ein falscher Schlüssel wird nicht behalten, ein richtiger schon', async () => {
  const m = await falschesModell([{ text: 'x' }], { schluessel: 'gut' }), t = {}, w = new Werkstatt({ daten: ordner('daten'), tresor: tresorAus(t), projektVorschlaege: [kleinerShop()] }); danach(() => w.beende());
  await assert.rejects(w.rufe('schluessel', { anbieter: 'eigen', schluessel: 'falsch', basis: m.basis }), /nimmt diesen Schlüssel nicht an/); assert.deepEqual(t, {});
  assert.equal((await w.rufe('schluessel', { anbieter: 'eigen', schluessel: ' gut ', basis: m.basis })).modelle, 1); assert.equal(JSON.parse(t.eigen).schluessel, 'gut'); await assert.rejects(w.rufe('schluessel', { anbieter: 'eigen', schluessel: 'falsch', basis: m.basis })); assert.equal(JSON.parse(t.eigen).schluessel, 'gut');
  const u = await w.rufe('modelle'); assert.ok(!JSON.stringify(u).includes('"gut"'), 'Schlüssel gehen nie an die Oberfläche'); assert.equal(u.anbieter.find((a) => a.id === 'eigen').verbunden, true);
  await assert.rejects(w.rufe('schluessel', { anbieter: 'google', schluessel: 'quatsch' }), /sieht nicht nach/); await assert.rejects(w.rufe('schluessel', { anbieter: 'cloudflare', schluessel: 'x'.repeat(40) }), /Konto-Nummer/);
  await w.rufe('schluesselWeg', { anbieter: 'eigen' }); assert.deepEqual(t, {});
});
test('eine Datei von Hand ändern: Prüfung, Zeilenenden, fremde Änderungen', async () => {
  const x = await werkstattMit([{ text: 'x' }]); fs.writeFileSync(pfad.join(x.shop, 'crlf.js'), "'use strict';\r\nconst a = 1;\r\n"); const d = await x.w.rufe('datei', { pfad: 'crlf.js' });
  assert.deepEqual((await x.w.rufe('speichereDatei', { pfad: 'crlf.js', text: d.text.replace('1', '2'), vorher: d.text })).fehler, []); assert.equal(x.lies('crlf.js'), "'use strict';\r\nconst a = 2;\r\n");
  assert.equal((await x.w.rufe('speichereDatei', { pfad: 'crlf.js', text: 'const a = ;' })).fehler.length, 1); await assert.rejects(x.w.rufe('speichereDatei', { pfad: 'crlf.js', text: 'x', vorher: 'y' }), /woanders geändert/);
  await assert.rejects(x.w.rufe('datei', { pfad: '.env' })); await assert.rejects(x.w.rufe('datei', { pfad: '../../etc/passwd' }));
});
test('speichert in Git, schlägt eine Zeile vor und lässt .env draußen', async () => {
  const shop = kleinerShop({ '.gitignore': 'node_modules\n' }), g = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: shop, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); g('init', '-q', '-b', 'rebrand'); g('config', 'user.name', 't'); g('config', 'user.email', 't@t'); g('add', '--', '.', ':!.env'); g('commit', '-qm', 'Start');
  const x = await werkstattMit([...AENDERE, { text: '„Knöpfe auf den Karten höher.“' }], { shop }); await x.mach('Mach die Knöpfe höher');
  assert.equal((await x.w.rufe('gitDiff', { datei: 'marke.css' })).plus, 1); const t = await x.w.rufe('gitVorschlag', { dateien: ['marke.css'] }); assert.equal(t, 'Knöpfe auf den Karten höher');
  await x.w.rufe('gitSpeichere', { dateien: ['marke.css'], text: t }); assert.match(g('log', '-1', '--pretty=%s'), /Knöpfe auf den Karten höher/); assert.doesNotMatch(g('ls-files'), /\.env/); await assert.rejects(x.w.rufe('gitSpeichere', { dateien: ['.env'], text: 'x' }));
});
test('eigene Befehle: erlaubte laufen mit Ausgabe, gesperrte nicht', async () => {
  const x = await werkstattMit([{ text: 'x' }]); assert.equal((await x.w.rufe('befehl', { text: 'node -e "console.log(6*7)"', lauf: 'a' })).code, 0); assert.match(x.ereignisse.filter((e) => e.art === 'befehl_ausgabe').map((e) => e.text).join(''), /42/);
  for (const b of ['rm -rf .', 'git push --force', 'cat .env']) assert.equal((await x.w.rufe('befehl', { text: b, lauf: 'b' })).gesperrt, true, b);
});
test('Einstellungen und Projektordner nehmen nur Sinnvolles an', async () => {
  const x = await werkstattMit([{ text: 'x' }]); await x.w.rufe('einstellung', { name: 'quelle', wert: 'laptop' }); assert.equal((await x.w.rufe('stand')).einstellungen.quelle, 'laptop'); await assert.rejects(x.w.rufe('einstellung', { name: '__proto__', wert: 1 })); await assert.rejects(x.w.rufe('einstellung', { name: 'projekt', wert: '/' }));
  await assert.rejects(x.w.rufe('projekt', { ordner: '/' }), /nicht das ganze Laufwerk/); await assert.rejects(x.w.rufe('projekt', { ordner: '/gibt/es/nicht' })); const leer = ordner('leer'); assert.equal((await x.w.rufe('projekt', { ordner: leer })).istMaios, false);
  for (const n of Object.keys(BEFEHLE)) assert.equal(typeof BEFEHLE[n], 'function');
});
