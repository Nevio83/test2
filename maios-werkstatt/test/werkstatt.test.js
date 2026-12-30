'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const pfad = require('path');
const { execFileSync } = require('child_process');
const { werkstattMit, falschesModell, kleinerShop, mitGithub, sperre, tresorAus, ordner, danach } = require('./hilfe');
const { Werkstatt, BEFEHLE } = require('../kern/werkstatt');
const { Projekt } = require('../kern/projekt');

// Was der letzten Antwort eines Auftrags schon wieder genommen ist
const zurueck = async (x, id) => { const a = await x.w.rufe('auftrag', { id }); return (a.zurueck[a.ansicht.at(-1).id] || []).sort(); };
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
  const n = new Werkstatt({ daten: x.daten, tresor: tresorAus({}), projektVorschlaege: () => [x.shop] }); danach(() => n.beende());
  const a = await n.rufe('auftrag', { id: r.id }); assert.equal(a.ansicht.length, 2); assert.equal(a.aenderungen[0].datei, 'marke.css'); assert.match((await n.rufe('vorher', { id: r.id, datei: 'marke.css' })).text, /44px/);
  const d = await n.rufe('aenderungen', { id: r.id }); assert.equal(d[0].bloecke.length, 1); assert.deepEqual(await n.rufe('zurueck', { id: r.id, datei: 'marke.css', block: 0 }), ['marke.css']); assert.match(x.lies('marke.css'), /44px/); assert.deepEqual((await n.rufe('auftrag', { id: r.id })).aenderungen, []);
  await n.rufe('loesche', { id: r.id }); await assert.rejects(n.rufe('auftrag', { id: r.id }), /gibt es nicht mehr/); await assert.rejects(n.rufe('auftrag', { id: '../../x' }), /Unbekannter/);
});
test('Zurückgenommenes lässt sich wiederherstellen, solange niemand sonst die Datei anfasst', async () => {
  const x = await werkstattMit([{ aufrufe: [{ name: 'edit_file', args: { path: 'marke.css', old_text: 'min-height: 44px', new_text: 'min-height: 48px' } }, { name: 'write_file', args: { path: 'infos/neu.html', content: '<p>Neu</p>\n' } }] }, { text: 'Fertig.' }]), vorher = x.lies('marke.css'), r = await x.mach('Knöpfe höher, neue Seite'), nachher = x.lies('marke.css'), stand = () => zurueck(x, r.id);
  assert.notEqual(nachher, vorher); assert.deepEqual(await stand(), []);
  assert.deepEqual((await x.w.rufe('zurueck', { id: r.id })).sort(), ['infos/neu.html', 'marke.css']); assert.equal(x.lies('marke.css'), vorher); assert.ok(!fs.existsSync(pfad.join(x.shop, 'infos', 'neu.html'))); assert.deepEqual(await stand(), ['infos/neu.html', 'marke.css']);
  await x.w.rufe('stelleHer', { id: r.id }); assert.equal(x.lies('marke.css'), nachher); assert.equal(x.lies('infos/neu.html'), '<p>Neu</p>\n'); assert.deepEqual(await stand(), []);
  // Nur eine Datei, und danach ändert jemand sie von Hand: Das darf Wiederherstellen nicht überschreiben.
  await x.w.rufe('zurueck', { id: r.id, datei: 'marke.css' }); assert.deepEqual(await stand(), ['marke.css']); fs.writeFileSync(pfad.join(x.shop, 'marke.css'), `${vorher}/* von Hand */\n`); assert.deepEqual(await stand(), []);
  assert.deepEqual(await x.w.rufe('stelleHer', { id: r.id }), []); assert.match(x.lies('marke.css'), /von Hand/);
});
test('jede Antwort weiß auch nach einer Nachfrage und nach weiteren Änderungen, was von ihr zurückgenommen ist', async () => {
  // 29.12.2026, Nevios Laptop: Nach einer Frage stand an der zurückgenommenen Änderung wieder „+1“, und die Knöpfe waren weg.
  const setze = (alt, neu) => ({ aufrufe: [{ name: 'edit_file', args: { path: 'marke.css', old_text: `min-height: ${alt}px`, new_text: `min-height: ${neu}px` } }] }), da = { text: 'Fertig, geändert in marke.css.' };
  const x = await werkstattMit([setze(44, 48), da, { text: 'Bis 900 Pixel.' }, setze(48, 50), da, setze(44, 52), da, setze(52, 54), da]), hoehe = () => Number(/min-height: (\d+)px/.exec(x.lies('marke.css'))[1]), id = (await x.mach('Knöpfe höher')).id;
  const karten = async () => { const a = await x.w.rufe('auftrag', { id }); return a.ansicht.filter((n) => (n.geaendert || []).length).map((n) => Boolean(a.zurueck[n.id])); }, runde = async (n) => (await x.w.rufe('auftrag', { id })).ansicht.filter((y) => (y.geaendert || []).length)[n].runde;
  assert.deepEqual(await karten(), [false]); await x.w.rufe('zurueck', { id, runde: await runde(0) }); assert.deepEqual(await karten(), [true]);
  // Eine Frage ändert daran nichts, und wiederherstellen geht weiter.
  await x.mach({ auftrag: id, text: 'Bis zu welcher Breite galt das?' }); assert.deepEqual(await karten(), [true]); assert.deepEqual(await x.w.rufe('stelleHer', { id }), ['marke.css']); assert.equal(hoehe(), 48); assert.deepEqual(await karten(), [false]);
  // Zwei Änderungen: Zurück geht erst die letzte, dann alles.
  await x.mach({ auftrag: id, text: 'Noch höher' }); assert.equal(hoehe(), 50); assert.deepEqual(await karten(), [false, false]);
  await x.w.rufe('zurueck', { id, runde: await runde(1) }); assert.equal(hoehe(), 48); assert.deepEqual(await karten(), [false, true]); await x.w.rufe('zurueck', { id }); assert.equal(hoehe(), 44); assert.deepEqual(await karten(), [true, true]);
  // Dieselbe Datei wird neu geändert: Die alten bleiben zurückgenommen, auch nach einem Neustart.
  await x.mach({ auftrag: id, text: 'Doch höher' }); assert.equal(hoehe(), 52); assert.deepEqual(await karten(), [true, true, false]); await x.w.beende();
  const n = new Werkstatt({ daten: x.daten, tresor: tresorAus({}), projektVorschlaege: () => [x.shop] }); danach(() => n.beende()); x.w = n; assert.deepEqual(await karten(), [true, true, false]);
  await n.rufe('zurueck', { id, datei: 'marke.css' }); assert.equal(hoehe(), 44); assert.deepEqual(await karten(), [true, true, true]);
});
test('ein falscher Schlüssel wird nicht behalten, ein richtiger schon', async () => {
  const m = await falschesModell([{ text: 'x' }], { schluessel: 'gut' }), t = {}, w = new Werkstatt({ daten: ordner('daten'), tresor: tresorAus(t), projektVorschlaege: () => [kleinerShop()] }); danach(() => w.beende());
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
test('holt den neuesten Stand: Hinweis von selbst, Fortschritt, neue Preise gelten sofort, währenddessen ruht alles andere', async () => {
  const h = mitGithub(), x = await werkstattMit([{ text: 'x' }], { shop: h.shop }), git = async () => (await x.w.rufe('stand')).git; h.neu('products.json', (t) => t.replace('29.99', '27.99'));
  assert.equal((await git()).neues, false); await x.w.rufe('gitNeues'); assert.equal((await git()).neues, true); assert.equal((await x.w.rufe('produkte', { frage: '58' }))[0].preis, '29,99 €');
  const holt = x.w.rufe('gitHole'); await assert.rejects(x.w.rufe('sende', { text: 'Hallo' }), /Gleich geht es weiter/); await assert.rejects(x.w.rufe('gitHole'), /Gleich geht es weiter/); assert.deepEqual(await holt, { neu: 1, dateien: 1, pakete: false });
  assert.equal((await git()).neues, false); assert.equal((await x.w.rufe('produkte', { frage: '58' }))[0].preis, '27,99 €'); assert.ok(x.ereignisse.some((e) => e.art === 'git_hole' && e.teil === 'einbauen')); assert.ok(x.ereignisse.some((e) => e.art === 'dateien' && e.dateien.includes('products.json')));
  assert.equal((await x.mach('Hallo')).status, 'fertig');
});
test('zum Speichern steht nur bereit, was in der Werkstatt geändert wurde, auch durch Befehle und nach einem Neustart', async () => {
  const h = mitGithub(); fs.writeFileSync(pfad.join(h.shop, 'altes-foto.txt'), 'x'); fs.appendFileSync(pfad.join(h.shop, 'home.js'), '// von woanders\n');
  const x = await werkstattMit(AENDERE, { shop: h.shop }), eigen = async (w = x.w) => (await w.rufe('git')).dateien.filter((d) => d.eigen).map((d) => d.datei).sort(); assert.deepEqual(await eigen(), []); assert.equal((await x.w.rufe('git')).dateien.length, 2);
  const r = await x.mach('Mach die Knöpfe höher'); assert.deepEqual(await eigen(), ['marke.css']); const v = await x.w.rufe('datei', { pfad: 'index.html' }); await x.w.rufe('speichereDatei', { pfad: 'index.html', text: v.text.replace('Willkommen', 'Hallo') });
  await x.w.rufe('befehl', { text: `node -e "require('fs').writeFileSync('gebaut.txt','x')"`, lauf: 'a' }); assert.deepEqual(await eigen(), ['gebaut.txt', 'index.html', 'marke.css']);
  await x.w.rufe('gitSpeichere', { dateien: ['index.html'], text: 'Neue Begrüßung' }); assert.deepEqual(await eigen(), ['gebaut.txt', 'marke.css']); await x.w.rufe('zurueck', { id: r.id }); assert.deepEqual(await eigen(), ['gebaut.txt']); await x.w.rufe('stelleHer', { id: r.id }); assert.deepEqual(await eigen(), ['gebaut.txt', 'marke.css']);
  await x.w.beende(); const n = new Werkstatt({ daten: x.daten, tresor: tresorAus({}), projektVorschlaege: () => [h.shop] }); danach(() => n.beende()); assert.deepEqual(await eigen(n), ['gebaut.txt', 'marke.css']);
  // Aus der Zeit, bevor das mitgeschrieben wurde: Es ergibt sich aus den Aufträgen.
  delete n.verzeichnis.wert.eigen; assert.deepEqual(await eigen(n), ['marke.css']);
  // Gleich nach dem Speichern zurückgenommen, während Git noch gefragt wird (29.12.2026): Da stand es unter „Nicht in der Werkstatt geändert“.
  await n.rufe('gitSpeichere', { dateien: ['marke.css'], text: 'Höher' }); const echt = n.git.stand; let weiter; n.git.stand = async function stand() { const s = await echt.call(this); await new Promise((ja) => { weiter = ja; }); return s; };
  const alt = n.rufe('git'); while (!weiter) await new Promise((ja) => { setTimeout(ja, 10); }); n.git.stand = echt; await n.rufe('zurueck', { id: r.id }); weiter(); await alt; assert.deepEqual(await eigen(n), ['marke.css']);
});
test('Zurücknehmen wirft nicht weg, was inzwischen von GitHub dazukam', async () => {
  const h = mitGithub({ 'marke.css': `.titel { font-size: 32px; }\n${'.zeile {}\n'.repeat(12)}.m-karte-knoepfe > * { min-height: 44px; }\n` }), x = await werkstattMit(AENDERE, { shop: h.shop }), r = await x.mach('Mach die Knöpfe höher'); await x.w.rufe('gitSpeichere', { dateien: ['marke.css'], text: 'Knöpfe höher' });
  h.neu('marke.css', (t) => t.replace('32px', '40px')); await x.w.rufe('gitHole'); const beides = x.lies('marke.css'); assert.match(beides, /40px[\s\S]*48px/);
  assert.equal((await x.w.rufe('aenderungen', { id: r.id }))[0].fremd, true); await assert.rejects(x.w.rufe('zurueck', { id: r.id }), /inzwischen auch woanders geändert/); assert.equal(x.lies('marke.css'), beides);
  // Stelle für Stelle geht: nur die eigene, die von GitHub bleibt.
  const b = (await x.w.rufe('aenderungen', { id: r.id }))[0].bloecke, i = b.findIndex((y) => y.zeilen.some((z) => z.art === '+' && /48px/.test(z.text))); await x.w.rufe('zurueck', { id: r.id, datei: 'marke.css', block: i }); assert.match(x.lies('marke.css'), /40px[\s\S]*44px/);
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
test('in einem geschützten Ordner: sagt es gleich, zieht mit den Aufträgen um, holt dort das Neueste und findet von da an hin', async (t) => {
  const x = mitGithub({ '.gitignore': '.env\n' }), k = await werkstattMit([...AENDERE, { text: 'Sie sind 48 Pixel hoch.' }, { aufrufe: [{ name: 'edit_file', args: { path: 'marke.css', old_text: 'min-height: 48px', new_text: 'min-height: 50px' } }] }, { text: 'Jetzt 50 Pixel.' }], { shop: x.shop });
  assert.equal((await k.w.rufe('stand')).projekt.gesperrt, null); const r = await k.mach('Mach die Knöpfe höher'); x.neu('home.js', (a) => `${a}// neu\n`);
  // Ab jetzt lässt Windows hier nichts mehr ändern.
  t.after(sperre(x.shop)); await assert.rejects(k.w.rufe('sende', { text: 'Mach die Schrift größer' }), (e) => e.art === 'gesperrt'); const ziel = pfad.join(k.w.projekte, pfad.basename(x.shop));
  { const p = k.ereignisse.findLast((e) => e.art === 'ort').projekt; assert.deepEqual([p.gesperrt, p.nurGit], [ziel, false]); } assert.equal((await k.w.rufe('auftraege')).length, 1, 'kein halber Auftrag in der Liste'); assert.equal((await k.mach('Wie hoch sind die Knöpfe?')).status, 'fertig', 'fragen geht auch hier');
  await assert.rejects(k.w.rufe('speichereDatei', { pfad: 'marke.css', text: 'x' }), (e) => e.art === 'gesperrt'); const zieht = k.w.rufe('umziehen'); await assert.rejects(k.w.rufe('sende', { text: 'x' }), /Gleich geht es weiter/); assert.deepEqual(await zieht, { ordner: ziel, neu: 1, pakete: false, fehler: null });
  const p = await k.w.rufe('projekt', { ordner: ziel }); assert.deepEqual([p.gesperrt, p.umgezogen], [null, null]); const lies = (n) => fs.readFileSync(pfad.join(ziel, n), 'utf8'); assert.match(lies('marke.css'), /48px/); assert.match(lies('home.js'), /\/\/ neu/); assert.deepEqual((await k.w.rufe('git')).dateien.filter((d) => d.eigen).map((d) => d.datei), ['marke.css']);
  // Derselbe Auftrag geht im neuen Ordner weiter und lässt sich dort zurücknehmen.
  assert.equal((await k.w.rufe('auftrag', { id: r.id })).ordner, ziel); assert.equal((await k.mach({ text: 'Mach sie noch etwas höher', auftrag: r.id })).status, 'fertig'); assert.match(lies('marke.css'), /50px/); assert.match(k.lies('marke.css'), /48px/); await k.w.rufe('zurueck', { id: r.id }); assert.match(lies('marke.css'), /44px/);
  // Wer den alten Ordner öffnet, erfährt, wo es weitergeht. Beim nächsten Start ist gleich der neue offen.
  assert.equal((await k.w.rufe('projekt', { ordner: x.shop })).umgezogen, ziel); await k.w.beende(); const n = new Werkstatt({ daten: k.daten, tresor: tresorAus({}) }); danach(() => n.beende()); assert.equal((await n.rufe('stand')).projekt.ordner, ziel);
  const vs = new Werkstatt({ daten: ordner('vscode'), gemeinsam: k.daten, tresor: tresorAus({}), projekt: x.shop }); danach(() => vs.beende()); assert.equal((await vs.rufe('stand')).projekt.umgezogen, ziel, 'auch in VS Code');
});
test('darf nur Git in diesem Ordner nichts, zeigt sich das an seinem Fehler', { skip: process.platform === 'win32' && 'prüft der Probelauf mit dem echten Schutz' }, async () => {
  const x = mitGithub(), k = await werkstattMit([{ text: 'x' }], { shop: x.shop }); x.neu('home.js', (a) => `${a}// neu\n`); assert.equal((await k.w.rufe('stand')).projekt.gesperrt, null);
  fs.symlinkSync('/gibt/es/nicht', pfad.join(x.shop, '.git', 'FETCH_HEAD')); await assert.rejects(k.w.rufe('gitHole'), (e) => e.art === 'gesperrt' && /darf Git nichts ändern/.test(e.message)); { const p = k.ereignisse.findLast((e) => e.art === 'ort').projekt; assert.ok(p.gesperrt); assert.equal(p.nurGit, true); }
  assert.equal((await k.w.rufe('umziehen')).neu, 1);
});
test('sperrt Windows den Ordner mitten im Auftrag, endet er mit dem Grund statt mit weiteren Versuchen', async (t) => {
  let auf = () => {}; t.after(() => auf()); const k = await werkstattMit((_r, nr) => { if (nr === 0) auf = sperre(k.shop); return nr === 0 ? AENDERE[1] : { text: 'Alles erledigt.' }; }), r = await k.mach('Mach die Knöpfe höher');
  assert.equal(r.status, 'fehler'); assert.equal(r.fehler.art, 'gesperrt'); assert.equal(k.m.gesehen.length, 1); assert.ok(k.ereignisse.some((e) => e.art === 'ort' && e.projekt.gesperrt));
});
test('liegt der Ordner nicht mehr da, ist nicht von einem Schutz die Rede, und wo er wieder auftaucht, geht es weiter', async () => {
  // Nevio, 29.12.2026: Er schob „vscode“ mit dem Shop darin aus „Dokumente“ nach „Projekte“, während die Werkstatt offen war.
  const x = await werkstattMit(AENDERE), r = await x.mach('Mach die Knöpfe höher'), alt = x.shop, neu = pfad.join(ordner('projekte'), pfad.basename(alt)); fs.renameSync(alt, neu);
  await assert.rejects(x.w.rufe('sende', { auftrag: r.id, text: 'Noch höher' }), (e) => e.art === 'weg' && /gibt es hier nicht mehr.*verschoben/.test(e.message));
  const s = await x.w.rufe('stand'), e = x.ereignisse.findLast((y) => y.art === 'projekt'); assert.deepEqual([s.projekt, s.verloren, s.vorschlaege, s.einstellungen.zuletzt], [null, alt, [], []]); assert.deepEqual([e.projekt, e.verloren], [null, alt]);
  assert.throws(() => new Projekt(alt).schreibe('marke.css', 'x'), { art: 'weg' }); assert.equal(fs.existsSync(alt), false, 'und niemand legt ihn halb neu an');
  await x.w.beende(); const n = new Werkstatt({ daten: x.daten, tresor: tresorAus({}), projektVorschlaege: () => [neu] }); danach(() => n.beende()); { const w = await n.rufe('stand'); assert.deepEqual([w.projekt, w.verloren, w.vorschlaege], [null, alt, [neu]], 'auch beim nächsten Start'); }
  assert.equal((await n.rufe('projekt', { ordner: neu })).ordner, neu); assert.equal((await n.rufe('stand')).verloren, null); assert.equal((await n.rufe('auftrag', { id: r.id })).ordner, neu);
  await n.rufe('zurueck', { id: r.id }); assert.match(fs.readFileSync(pfad.join(neu, 'marke.css'), 'utf8'), /min-height: 44px/);
});
test('ein neues Projekt: leerer Ordner, das Modell legt die Seite an, die Vorschau zeigt sie', async () => {
  const k = await werkstattMit([{ aufrufe: [{ name: 'list_files', args: { path: '.' } }] }, { aufrufe: [{ name: 'write_file', args: { path: 'index.html', content: '<!DOCTYPE html><html lang="de"><head><title>Snake</title></head><body><h1>Snake</h1></body></html>\n' } }] }, { text: 'Das Spiel steht in index.html.' }]);
  const { ordner: o } = await k.w.rufe('neuesProjekt', { name: 'Snake' }), p = await k.w.rufe('projekt', { ordner: o }); assert.deepEqual([p.name, p.istMaios, p.gesperrt], ['Snake', false, null]); const r = await k.mach('Bau ein Snake-Spiel'); assert.equal(r.status, 'fertig');
  const system = k.m.gesehen[0].messages[0].content; assert.match(system, /folder is still empty/); assert.match(system, /index\.html/); assert.doesNotMatch(system, /Maios shop|products\.json/); assert.deepEqual(r.schritte.map((s) => s.kurz)[0], 'noch leer');
  const v = await k.w.rufe('vorschauStarte'); assert.match(await (await fetch(`${v.adresse}/`)).text(), /<h1>Snake<\/h1>/); await assert.rejects(k.w.rufe('neuesProjekt', { name: 'Snake' }), /gibt es in .* schon/);
});
