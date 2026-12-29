'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const pfad = require('path');
const { execFileSync } = require('child_process');
const { Projekt } = require('../kern/projekt');
const { Produkte, KARTE, systemtext } = require('../kern/wissen');
const { hinweise } = require('../kern/hinweise');
const { Git, zweigName } = require('../kern/git');
const { tokenVon } = require('../kern/wechsler');
const { fuehreAus } = require('../kern/werkzeuge');
const { kleinerShop, ordner, REPO } = require('./hilfe');

test('kein Weg führt aus dem Projektordner heraus', () => {
  const o = kleinerShop(), p = new Projekt(o);
  for (const x of ['../x', '..\\..\\x', '/etc/passwd', 'infos/../../x', 'C:\\Windows\\x']) assert.throws(() => p.leseGanz(x), x);
  assert.throws(() => p.schreibe('../boese.txt', 'x')); assert.throws(() => p.schreibe('.env', 'x')); assert.throws(() => p.schreibe('node_modules/x.js', 'x')); assert.throws(() => p.leseGanz('.env'), /locked/);
  if (process.platform !== 'win32') { const fremd = ordner('fremd'); fs.writeFileSync(pfad.join(fremd, 'g.txt'), 'x'); fs.symlinkSync(fremd, pfad.join(o, 'link')); assert.throws(() => p.leseGanz('link/g.txt'), /leads out/); }
  for (const x of ['/marke.css', '.\\marke.css', `${p.name}/marke.css`, 'http://localhost:3000/marke.css?v=2', pfad.join(o, 'marke.css')]) assert.equal(p.leseGanz(x).rel, 'marke.css', x);
});
test('legt Dateien mit Umlauten und Leerzeichen an und löscht sie wieder', () => {
  const o = kleinerShop(), p = new Projekt(o), n = 'produkt bilder/Größe [neu].txt', da = () => fs.existsSync(pfad.join(o, n)); p.schreibe(n, 'ä'); assert.ok(da()); assert.equal(p.leseGanz(n).text, 'ä'); p.loesche(n); assert.ok(!da());
});
test('Listen und Suche zeigen keine Zugangsdaten', async () => {
  const p = new Projekt(kleinerShop()); assert.ok(!(await p.liste()).includes('.env')); assert.equal((await p.suche({ text: 'STRIPE_SECRET' })).gesamt, 0);
  const r = await p.suche({ text: 'in den warenkorb' }); assert.equal(r.treffer[0].datei, 'home.js'); assert.equal(r.treffer[0].zeilen[0].zeile, 3);
});
test('findet Produkte trotz Tippfehler und Umlaut', () => {
  const l = new Produkte(new Projekt(kleinerShop())); assert.equal(l.treffer('reinigungsbuerste')[0].id, 58); assert.equal(l.treffer('Ladepat')[0].id, 65); assert.equal(l.treffer('58')[0].id, 58); assert.equal(l.treffer('Lampe')[0].id, 87); assert.equal(l.treffer('Schuhe').length, 0);
  assert.match(l.zeile(l.finde(87)), /nicht lieferbar/);
});
test('der Hinweis führt vom Knopftext zur richtigen CSS-Zeile', async () => {
  const p = new Projekt(kleinerShop()), h = await hinweise({ text: 'Der Knopf „In den Warenkorb“ auf den Karten soll höher sein.', projekt: p, produkte: new Produkte(p), umfang: 'klein' });
  assert.ok(h.some((z) => /marke\.css:4 {2}\.m-karte-knoepfe > \*/.test(z)), h.join('\n'));
});

test('ein Befehl läuft wie im Terminal: Umlaute, Anführungszeichen, Verkettung, Fehlernummer', async () => {
  const o = kleinerShop(), r = await fuehreAus(`echo Größe && node -e "console.log('a>b & c! für 100 %')" && node -e "process.exit(3)" && echo nie`, o);
  assert.equal(r.code, 3, r.ausgabe); assert.match(r.ausgabe, /^Größe/); assert.match(r.ausgabe, /a>b & c! für 100 %/); assert.ok(!/nie/.test(r.ausgabe) && !fs.existsSync(pfad.join(o, 'b')));
  assert.equal((await fuehreAus('gibtesnicht-xyz', o)).code === 0, false);
});

const daRepo = fs.existsSync(pfad.join(REPO, 'products.json')) && fs.existsSync(pfad.join(REPO, 'marke.css'));
test('jede Datei auf der Landkarte gibt es wirklich, und jedes Stylesheet lädt auch eine Seite', { skip: !daRepo }, async () => {
  // Zieht eine Datei im Shop um, schickt die Landkarte sonst jedes Modell ins Leere.
  const fehlt = [];
  for (const [, wo] of KARTE) for (const [, n] of wo.matchAll(/(?:^|[\s,(])((?:[\w-]+\/)*[\w-]+\.(?:js|css|html|json|md))\b/g)) if (!fs.existsSync(pfad.join(REPO, n))) fehlt.push(n);
  const p = new Projekt(REPO), alt = await p.totes(); assert.deepEqual(fehlt, []); assert.ok(p.istMaios); assert.deepEqual(KARTE.flatMap(([, wo]) => [...wo.matchAll(/[\w/-]+\.css/g)].map(([n]) => n)).filter((n) => alt.has(n)), []);
});
test('die Anweisung bleibt klein: groß unter 2.600 Token, klein unter 500', { skip: !daRepo }, () => {
  const p = new Projekt(REPO);
  assert.ok(tokenVon(systemtext({ projekt: p, modus: 'machen', umfang: 'gross' }), []) < 2600); assert.ok(tokenVon(systemtext({ projekt: p, modus: 'machen', umfang: 'klein' }), []) < 500);
});
test('in einem leeren Ordner sagt die Anweisung, womit es losgeht, und nennt nichts vom Shop', () => {
  const p = new Projekt(ordner('leer')), t = (umfang, modus) => systemtext({ projekt: p, modus, umfang, dateien: [] });
  for (const u of ['gross', 'klein']) { assert.match(t(u, 'machen'), /still empty[\s\S]*write_file[\s\S]*index\.html/); assert.doesNotMatch(t(u, 'fragen'), /write_file/); assert.doesNotMatch(t(u, 'machen'), /marke\.css|products\.json/); }
  assert.ok(tokenVon(t('klein', 'machen'), []) < 500);
});

const g = (o, ...a) => execFileSync('git', a, { cwd: o, encoding: 'utf8', env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' } });
test('speichert auf main nie direkt, sondern auf einem neuen Zweig, und nur Ausgewähltes', async () => {
  const o = kleinerShop({ '.gitignore': 'node_modules\n' }), git = new Git(o);
  assert.equal((await git.stand()).da, false);
  g(o, 'init', '-q', '-b', 'main'); g(o, 'config', 'user.name', 't'); g(o, 'config', 'user.email', 't@t'); g(o, 'add', 'home.js', 'marke.css', 'index.html'); g(o, 'commit', '-q', '-m', 'Anfang');
  fs.appendFileSync(pfad.join(o, 'home.js'), '// neu\n'); fs.appendFileSync(pfad.join(o, 'marke.css'), '.x {}\n');
  const s = await git.stand(); assert.ok(s.aufMain); assert.ok(!s.dateien.some((d) => d.datei === '.env')); assert.equal(s.dateien.find((d) => d.datei === 'home.js').art, 'geaendert'); assert.equal(s.dateien.find((d) => d.datei === 'products.json').art, 'neu');
  const r = await git.speichere(['home.js', '.env'], 'Kommentar größer gemacht'); assert.equal(r.zweig, 'werkstatt/kommentar-groesser-gemacht');
  assert.equal(g(o, 'show', '--name-only', '--format=', 'HEAD').trim(), 'home.js'); assert.equal(g(o, 'rev-list', '--count', 'main').trim(), '1');
  assert.ok((await git.stand()).dateien.some((d) => d.datei === 'marke.css'));
  g(o, 'switch', '-q', 'main'); await assert.rejects(git.hochladen(), /live/);
});
test('lädt den Arbeitszweig hoch', async () => {
  const fern = ordner('fern'), o = kleinerShop(), git = new Git(o); g(fern, 'init', '-q', '--bare');
  g(o, 'init', '-q', '-b', 'main'); g(o, 'config', 'user.name', 't'); g(o, 'config', 'user.email', 't@t'); g(o, 'add', 'home.js'); g(o, 'commit', '-q', '-m', 'a'); g(o, 'remote', 'add', 'origin', fern);
  fs.appendFileSync(pfad.join(o, 'home.js'), '//\n'); const { zweig } = await git.speichere(['home.js'], 'Zweite Fassung'); await git.hochladen();
  assert.match(g(fern, 'branch', '--list'), new RegExp(zweig)); assert.equal((await git.stand()).voraus, 0); assert.equal(zweigName('Ä ß: Größe!'), 'werkstatt/ae-ss-groesse');
});
