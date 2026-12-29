'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const pfad = require('path');
const { pathToFileURL } = require('url');
const { execFileSync } = require('child_process');
const ort = require('../kern/ort');
const { Git } = require('../kern/git');
const { ordner, kleinerShop, mitGithub, sperre } = require('./hilfe');

const g = (o, ...a) => execFileSync('git', a, { cwd: o, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const lies = (o, n) => fs.readFileSync(pfad.join(o, n), 'utf8'), da = (o, n) => fs.existsSync(pfad.join(o, n));
const schreib = (o, n, t) => { fs.mkdirSync(pfad.dirname(pfad.join(o, n)), { recursive: true }); fs.writeFileSync(pfad.join(o, n), t); };
// Jede Datei samt .git, mit Inhalt und Zeit: So fällt auf, wenn im alten Ordner auch nur etwas angefasst wurde.
const abdruck = (o) => fs.readdirSync(o, { recursive: true }).sort().map((n) => { const s = fs.statSync(pfad.join(o, n)); return s.isFile() ? `${n} ${s.mtimeMs} ${fs.readFileSync(pfad.join(o, n), 'latin1')}` : n; });

test('merkt, ob sich in einem Ordner etwas ändern lässt, und lässt nichts liegen', (t) => {
  const o = ordner(); assert.equal(ort.darfSchreiben(o), true); assert.deepEqual(fs.readdirSync(o), []);
  const auf = sperre(o); t.after(auf); assert.equal(ort.darfSchreiben(o), false); auf(); assert.equal(ort.darfSchreiben(o), true);
  const voll = sperre(o, 'ENOSPC'); t.after(voll); assert.equal(ort.darfSchreiben(o), true, 'eine volle Festplatte ist kein geschützter Ordner');
});
test('legt neue Projekte unter einem Namen an, den Windows nimmt, und nie über etwas, das es schon gibt', () => {
  const wo = ordner(); assert.equal(ort.ordnerName('  Mein: "Spiel"?  '), 'Mein Spiel'); assert.equal(ort.ordnerName('Übung 1.'), 'Übung 1'); assert.equal(ort.ordnerName('con'), 'Projekt con'); assert.equal(ort.ordnerName('../../etc'), 'etc');
  const o = ort.neuesProjekt('Snake', wo); assert.equal(o, pfad.join(wo, 'Snake')); assert.deepEqual(fs.readdirSync(o), []); assert.equal(ort.neuesProjekt('Snake', wo), o, 'ein leerer Ordner darf schon da sein');
  schreib(o, 'index.html', 'x'); assert.throws(() => ort.neuesProjekt('Snake', wo), /gibt es in .* schon/); assert.throws(() => ort.neuesProjekt(' ??? ', wo), /Namen/);
});
test('bringt den Shop in einen freien Ordner: derselbe Stand, eigene offene Dateien, Bausteine, keine Zugangsdaten', async () => {
  const x = mitGithub({ '.gitignore': '.env\nnode_modules\n' }), wo = ordner('projekte'); schreib(x.shop, 'eigen.css', '.a {}\n'); g(x.shop, 'add', 'eigen.css'); g(x.shop, 'commit', '-qm', 'Nur hier'); x.neu('marke.css', (t) => `${t}.neu {}\n`);
  schreib(x.shop, 'home.js', '// in der Werkstatt\n'); schreib(x.shop, 'bericht.txt', 'aus einem anderen Programm\n'); fs.rmSync(pfad.join(x.shop, 'infos/versand.html')); schreib(x.shop, '.env', 'GEHEIM=1\n'); schreib(x.shop, 'node_modules/express/index.js', 'module.exports = 1;\n');
  const vorher = abdruck(x.shop), f = ort.freierOrt(x.shop, wo), melde = []; assert.deepEqual(f, { ordner: pfad.join(wo, pfad.basename(x.shop)), da: false });
  await ort.zieheUm({ git: new Git(x.shop), ziel: f.ordner, offene: ['home.js', 'infos/versand.html'], melde: (e) => melde.push(e.teil) });
  assert.deepEqual(abdruck(x.shop), vorher, 'der alte Ordner bleibt, wie er war'); assert.ok(melde.includes('kopieren') && melde.includes('bausteine'));
  assert.deepEqual([da(f.ordner, '.env'), da(f.ordner, 'bericht.txt'), da(f.ordner, 'infos/versand.html'), da(f.ordner, 'node_modules/express/index.js')], [false, false, false, true]); assert.equal(lies(f.ordner, 'home.js'), '// in der Werkstatt\n'); assert.equal(lies(f.ordner, 'eigen.css'), '.a {}\n');
  const neu = new Git(f.ordner), s = await neu.stand(); assert.deepEqual([s.zweig, s.fern, s.voraus, s.zurueck], ['rebrand', 'origin/rebrand', 1, 0]); assert.deepEqual(s.dateien.map((d) => d.datei).sort(), ['home.js', 'infos/versand.html']); assert.equal(g(f.ordner, 'config', 'user.email'), 't@t\n'); assert.equal(g(f.ordner, 'rev-parse', 'HEAD'), g(x.shop, 'rev-parse', 'HEAD'));
  assert.equal((await neu.hole()).neu, 1); assert.match(lies(f.ordner, 'marke.css'), /\.neu/); await neu.speichere(['home.js'], 'Aus dem neuen Ordner'); await neu.hochladen(); assert.equal((await neu.stand()).voraus, 0);
  assert.deepEqual(ort.freierOrt(x.shop, wo), { ordner: f.ordner, da: true }, 'beim nächsten Mal liegt es dort schon');
});
test('auch ein Ordner, der nur die letzten Stände kennt, kommt mit', async () => {
  const x = mitGithub(), flach = ordner('flach'), ziel = pfad.join(ordner('projekte'), 'Maios'); x.neu('marke.css', (t) => `${t}.neu {}\n`); g(flach, 'clone', '-q', '--depth', '1', pathToFileURL(g(x.shop, 'remote', 'get-url', 'origin').trim()).href, '.');
  await ort.zieheUm({ git: new Git(flach), ziel }); assert.match(lies(ziel, 'marke.css'), /\.neu/); assert.equal(g(ziel, 'rev-list', '--count', 'HEAD'), '1\n');
  x.neu('home.js', (t) => `${t}// neu\n`); assert.equal((await new Git(ziel).hole()).neu, 1); assert.match(lies(ziel, 'home.js'), /\/\/ neu/);
});
test('ein Ordner ohne Git kommt ganz mit, nur ohne Zugangsdaten', async () => {
  const o = kleinerShop({ 'node_modules/a/cert.pem': 'x', 'schluessel/privat.pem': 'x', '.github/x.yml': 'a: 1\n' }), wo = ordner('projekte'), f = ort.freierOrt(o, wo); await ort.zieheUm({ git: new Git(o), ziel: f.ordner });
  const alle = (x) => fs.readdirSync(x, { recursive: true }).filter((n) => fs.statSync(pfad.join(x, n)).isFile()).map((n) => n.replace(/\\/g, '/')).sort(); assert.deepEqual(alle(f.ordner), alle(o).filter((n) => !['.env', 'schluessel/privat.pem'].includes(n)));
});
test('nimmt nie einen Ordner, in dem schon etwas anderes liegt, und räumt nach einem Abbruch auf', async (t) => {
  const x = mitGithub(), wo = ordner('projekte'), name = pfad.basename(x.shop); schreib(wo, `${name}/fremd.txt`, 'x'); const f = ort.freierOrt(x.shop, wo); assert.deepEqual(f, { ordner: pfad.join(wo, `${name} 2`), da: false });
  const kopie = fs.promises.cp; t.after(() => { fs.promises.cp = kopie; }); schreib(x.shop, 'node_modules/a.js', '1'); fs.promises.cp = async () => { throw Object.assign(new Error('voll'), { code: 'ENOSPC' }); };
  await assert.rejects(ort.zieheUm({ git: new Git(x.shop), ziel: f.ordner }), /Festplatte ist voll/); assert.ok(!fs.existsSync(f.ordner)); fs.promises.cp = kopie;
  // Lässt sich das Halbe nicht wegräumen, steht trotzdem da, woran es lag, und beim nächsten Mal fängt es von vorn an.
  const weg = fs.promises.rm; t.after(() => { fs.promises.rm = weg; }); fs.promises.cp = async () => { fs.promises.rm = async (p, o) => { if (pfad.basename(p) === '.git') throw Object.assign(new Error('EPERM'), { code: 'EPERM' }); return weg(p, o); }; throw Object.assign(new Error('voll'), { code: 'ENOSPC' }); };
  await assert.rejects(ort.zieheUm({ git: new Git(x.shop), ziel: f.ordner }), /Festplatte ist voll/); fs.promises.cp = kopie; fs.promises.rm = weg; assert.ok(da(f.ordner, '.git')); assert.deepEqual(ort.freierOrt(x.shop, wo), f);
  // Beim letzten Mal ging mittendrin der Strom aus: Was halb da ist, zählt nicht.
  schreib(f.ordner, '.werkstatt-unfertig', ''); schreib(f.ordner, 'halb.js', 'x'); assert.deepEqual(ort.freierOrt(x.shop, wo), f); await ort.zieheUm({ git: new Git(x.shop), ziel: f.ordner }); assert.ok(!da(f.ordner, 'halb.js') && !da(f.ordner, '.werkstatt-unfertig') && da(f.ordner, 'marke.css')); assert.equal(lies(wo, `${name}/fremd.txt`), 'x');
  const platz = fs.statfsSync; t.after(() => { fs.statfsSync = platz; }); fs.statfsSync = () => ({ bavail: 200, bsize: 1e6 }); await assert.rejects(ort.zieheUm({ git: new Git(x.shop), ziel: pfad.join(wo, 'neu') }), /zu wenig Platz.*0,2 GB/); assert.ok(!da(wo, 'neu'));
});
