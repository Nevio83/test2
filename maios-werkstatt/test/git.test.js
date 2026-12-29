'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const pfad = require('path');
const { execFileSync } = require('child_process');
const { Git } = require('../kern/git');
const { kleinerShop, ordner } = require('./hilfe');

const g = (o, ...a) => execFileSync('git', a, { cwd: o, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const lies = (o, n) => fs.readFileSync(pfad.join(o, n), 'utf8').replace(/\r\n/g, '\n'), da = (o, n) => fs.existsSync(pfad.join(o, n));
const schreib = (o, n, t) => { fs.mkdirSync(pfad.dirname(pfad.join(o, n)), { recursive: true }); if (t === null) fs.rmSync(pfad.join(o, n)); else fs.writeFileSync(pfad.join(o, n), t); };
const ersetze = (o, n, a, b) => schreib(o, n, lies(o, n).replace(a, b));
// Alles im Ordner außer .git, zum Vergleichen
function alles(o, wo = '') { const m = {}; for (const e of fs.readdirSync(pfad.join(o, wo), { withFileTypes: true })) { const r = wo ? `${wo}/${e.name}` : e.name; if (r === '.git') continue; if (e.isDirectory()) Object.assign(m, alles(o, r)); else m[r] = lies(o, r); } return m; }

// GitHub im Kleinen: fern liegt oben, hier arbeitet die Werkstatt, dort jemand anders.
function dreier(zweig = 'rebrand') {
  const fern = ordner('fern'), dort = kleinerShop({ '.gitignore': '.env\nnode_modules\n', 'alt.css': '.alt {}\n' }), hier = ordner('hier');
  g(fern, 'init', '-q', '--bare', '-b', zweig); g(dort, 'init', '-q', '-b', zweig); g(dort, 'config', 'user.name', 'd'); g(dort, 'config', 'user.email', 'd@d'); g(dort, 'add', '-A'); g(dort, 'commit', '-qm', 'Anfang'); g(dort, 'remote', 'add', 'origin', fern); g(dort, 'push', '-q', '-u', 'origin', zweig);
  g(hier, 'clone', '-q', fern, '.'); g(hier, 'config', 'user.name', 'h'); g(hier, 'config', 'user.email', 'h@h');
  return { fern, dort, hier, git: new Git(hier), neu(dateien, text = 'Neues') { for (const [n, t] of Object.entries(dateien)) schreib(dort, n, t); g(dort, 'add', '-A'); g(dort, 'commit', '-qm', text); g(dort, 'push', '-q'); return g(dort, 'rev-parse', 'HEAD').trim(); } };
}

test('merkt, dass es auf GitHub etwas Neues gibt, ohne etwas herunterzuladen', async () => {
  const x = dreier(); await x.git.siehNach(); assert.equal((await x.git.stand()).neues, false);
  const k = x.neu({ 'marke.css': `${lies(x.dort, 'marke.css')}.neu {}\n` }); assert.equal((await x.git.stand()).neues, false);
  await x.git.siehNach(); const s = await x.git.stand(); assert.equal(s.neues, true); assert.equal(s.zurueck, 0); assert.throws(() => g(x.hier, 'cat-file', '-e', k), 'nichts heruntergeladen');
});
test('holt den neuesten Stand, und was hier noch nicht gespeichert ist, bleibt', async () => {
  const x = dreier(); schreib(x.hier, 'home.js', '// von mir\n'); schreib(x.hier, 'notiz.txt', 'nur hier\n');
  x.neu({ 'marke.css': `${lies(x.dort, 'marke.css')}.neu {}\n`, 'produkt bilder/größe [1].css': '.x {}\n', 'alt.css': null }); x.neu({ 'infos/neu.html': '<p>Neu</p>\n' });
  const schritte = [], r = await x.git.hole((e) => schritte.push(e.teil)); assert.equal(r.neu, 2); assert.deepEqual(r.dateien.sort(), ['alt.css', 'infos/neu.html', 'marke.css', 'produkt bilder/größe [1].css']);
  assert.match(lies(x.hier, 'marke.css'), /\.neu/); assert.ok(!da(x.hier, 'alt.css')); assert.equal(lies(x.hier, 'home.js'), '// von mir\n'); assert.equal(lies(x.hier, 'notiz.txt'), 'nur hier\n'); assert.ok(schritte.includes('laden') && schritte.includes('einbauen'));
  const s = await x.git.stand(); assert.equal(s.neues, false); assert.deepEqual(s.dateien.map((d) => d.datei).sort(), ['home.js', 'notiz.txt']); assert.deepEqual(await x.git.hole(), { neu: 0, dateien: [] });
});
test('trifft Neues auf eine ungespeicherte Datei, ändert sich nichts; nach dem Speichern passt beides zusammen', async () => {
  const x = dreier(); ersetze(x.hier, 'marke.css', '32px', '40px'); x.neu({ 'marke.css': `${lies(x.dort, 'marke.css')}.neu {}\n`, 'a-neu.css': '.a {}\n' });
  const vorher = alles(x.hier); await assert.rejects(x.git.hole(), /marke\.css ist hier und auf GitHub geändert/); assert.deepEqual(alles(x.hier), vorher); assert.equal((await x.git.stand()).neues, true);
  await x.git.speichere(['marke.css'], 'Titel größer'); await assert.rejects(x.git.hochladen(), /Hol zuerst den neuesten Stand/);
  await x.git.hole(); assert.match(lies(x.hier, 'marke.css'), /40px[\s\S]*\.neu/); assert.match(g(x.hier, 'log', '-1', '--format=%s'), /Neuesten Stand von GitHub geholt/); await x.git.hochladen(); assert.equal((await x.git.stand()).voraus, 0);
});
test('dieselbe Stelle hier und dort geändert: der Ordner bleibt, wie er war', async () => {
  const x = dreier(); ersetze(x.hier, 'marke.css', '32px', '40px'); await x.git.speichere(['marke.css'], 'Titel größer'); schreib(x.hier, 'home.js', '// offen\n'); schreib(x.hier, 'notiz.txt', 'x\n');
  x.neu({ 'marke.css': lies(x.dort, 'marke.css').replace('32px', '28px'), 'a-neu.css': '.a {}\n' }); const vorher = alles(x.hier), kopf = g(x.hier, 'rev-parse', 'HEAD');
  await assert.rejects(x.git.hole(), /In marke\.css ist hier und auf GitHub dieselbe Stelle geändert/); assert.deepEqual(alles(x.hier), vorher); assert.equal(g(x.hier, 'rev-parse', 'HEAD'), kopf);
  const s = await x.git.stand(); assert.ok(!s.dateien.some((d) => d.art === 'konflikt')); assert.equal(s.neues, true); assert.throws(() => g(x.hier, 'rev-parse', '-q', '--verify', 'MERGE_HEAD'));
});
test('auf main entsteht nichts Eigenes: vorspulen ja, zusammenführen nein', async () => {
  const x = dreier('main'); x.neu({ 'marke.css': '.a {}\n' }); assert.equal((await x.git.hole()).neu, 1); assert.equal(lies(x.hier, 'marke.css'), '.a {}\n');
  schreib(x.hier, 'home.js', '//\n'); g(x.hier, 'commit', '-qam', 'eigener Stand auf main'); x.neu({ 'marke.css': '.b {}\n' }); await assert.rejects(x.git.hole(), /„main“ liegen hier eigene Stände/); assert.equal(lies(x.hier, 'marke.css'), '.a {}\n');
});
test('bleibt Git mittendrin hängen, steht danach alles wieder wie vorher, und der nächste Versuch klappt', async () => {
  const x = dreier(); schreib(x.hier, 'home.js', '// von mir\n'); schreib(x.hier, 'notiz.txt', 'x\n');
  x.neu({ 'a.css': '.a {}\n', 'marke.css': '.neu {}\n', 'alt.css': null, 'infos/neu.html': '<p>Neu</p>\n', 'z.js': '// z\n' });
  // Diese eine Datei lässt sich nicht schreiben, wie eine, die in einem anderen Programm offen ist.
  g(x.hier, 'config', 'filter.klemmt.clean', 'cat'); g(x.hier, 'config', 'filter.klemmt.smudge', 'false'); g(x.hier, 'config', 'filter.klemmt.required', 'true'); schreib(x.hier, '.git/info/attributes', 'z.js filter=klemmt\n');
  const vorher = alles(x.hier); await assert.rejects(x.git.hole(), /so geblieben, wie er war/); assert.deepEqual(alles(x.hier), vorher); assert.deepEqual((await x.git.stand()).dateien.map((d) => d.datei).sort(), ['home.js', 'notiz.txt']);
  schreib(x.hier, '.git/info/attributes', ''); assert.equal((await x.git.hole()).neu, 1); assert.equal(lies(x.hier, 'marke.css'), '.neu {}\n'); assert.equal(lies(x.hier, 'home.js'), '// von mir\n');
});
test('was hier schon genauso liegt wie auf GitHub, ist nicht im Weg', async () => {
  const x = dreier(); x.neu({ 'marke.css': '.neu {}\n', 'infos/neu.html': '<p>Neu</p>\n' }); schreib(x.hier, 'marke.css', '.neu {}\n'); schreib(x.hier, 'infos/neu.html', '<p>Neu</p>\n');
  assert.equal((await x.git.hole()).neu, 1); assert.deepEqual((await x.git.stand()).dateien, []); assert.equal(lies(x.hier, 'infos/neu.html'), '<p>Neu</p>\n');
  // Weicht auch nur eine ab, wird keine angefasst.
  x.neu({ 'a.css': '.a {}\n', 'b.css': '.b {}\n' }); schreib(x.hier, 'a.css', '.a {}\n'); schreib(x.hier, 'b.css', '.meins {}\n'); await assert.rejects(x.git.hole(), /b\.css/); assert.equal(lies(x.hier, 'a.css'), '.a {}\n'); assert.equal(lies(x.hier, 'b.css'), '.meins {}\n');
});
// In Marketing/trends/vorrat.md stehen im Shop gemischte Zeilenenden. Git hält so eine Datei für geändert, sobald sie jemand anschaut.
function mitVorrat() {
  const x = dreier(); schreib(x.dort, 'vorrat.md', 'eins\r\nzwei\n'); g(x.dort, '-c', 'core.autocrlf=false', 'add', 'vorrat.md'); schreib(x.dort, '.gitattributes', '*.md text eol=lf\n'); g(x.dort, 'add', '.gitattributes'); g(x.dort, 'commit', '-qm', 'Vorrat'); g(x.dort, 'push', '-q');
  return { ...x, vorrat: () => fs.readFileSync(pfad.join(x.hier, 'vorrat.md'), 'utf8'), schau: () => fs.utimesSync(pfad.join(x.hier, 'vorrat.md'), new Date(), new Date(Date.now() + 5000)) };
}
test('sind an einer Datei nur die Zeilenenden anders, hält sie das Holen nicht auf', async () => {
  const x = mitVorrat(); await x.git.hole(); x.schau(); assert.deepEqual((await x.git.stand()).dateien.map((d) => d.datei), ['vorrat.md']);
  // Bleibt Git mittendrin hängen, liegt sie danach wieder so da wie vorher.
  x.neu({ 'vorrat.md': 'eins\nzwei\ndrei\n', 'z.js': '// z\n' }); g(x.hier, 'config', 'filter.klemmt.smudge', 'false'); g(x.hier, 'config', 'filter.klemmt.required', 'true'); schreib(x.hier, '.git/info/attributes', 'z.js filter=klemmt\n');
  const vorher = alles(x.hier); await assert.rejects(x.git.hole(), /so geblieben, wie er war/); assert.deepEqual(alles(x.hier), vorher); assert.equal(x.vorrat(), 'eins\r\nzwei\n'); schreib(x.hier, '.git/info/attributes', '');
  assert.equal((await x.git.hole()).neu, 1); assert.equal(x.vorrat(), 'eins\nzwei\ndrei\n'); assert.deepEqual((await x.git.stand()).dateien, []);
});
test('mit eigenen Ständen und Ungespeichertem geht beim Holen nichts verloren', async () => {
  // Scheitert „git merge“ hier, setzt es den Ordner zurück, und wegen vorrat.md bekommt es das Ungespeicherte danach nicht wieder hin.
  const x = mitVorrat(), nur = (n, t) => { schreib(x.dort, n, t); g(x.dort, 'add', n); g(x.dort, 'commit', '-qm', n); g(x.dort, 'push', '-q'); };
  await x.git.hole(); ersetze(x.hier, 'marke.css', '32px', '40px'); await x.git.speichere(['marke.css'], 'Titel größer'); schreib(x.hier, 'home.js', '// lange daran gesessen\n'); schreib(x.hier, 'vorrat.md', 'eins\r\nmeins\n');
  nur('home.js', '// von dort\n'); let vorher = alles(x.hier); await assert.rejects(x.git.hole(), /^Error: home\.js ist hier und auf GitHub geändert/); assert.deepEqual(alles(x.hier), vorher); assert.equal(x.vorrat(), 'eins\r\nmeins\n');
  nur('vorrat.md', 'eins\ndeins\n'); await assert.rejects(x.git.hole(), /^Error: home\.js, vorrat\.md sind hier und auf GitHub geändert/); assert.deepEqual(alles(x.hier), vorher);
  // Gespeichert kommt beides zusammen, nur bei derselben Stelle nicht.
  await x.git.speichere(['vorrat.md'], 'Vorrat'); vorher = alles(x.hier); await assert.rejects(x.git.hole(), /^Error: In vorrat\.md ist hier und auf GitHub dieselbe Stelle geändert/); assert.deepEqual(alles(x.hier), vorher);
  g(x.hier, 'reset', '-q', '--hard', 'HEAD~1'); x.schau(); assert.equal((await x.git.hole()).neu, 2); assert.equal(x.vorrat(), 'eins\ndeins\n'); assert.match(lies(x.hier, 'marke.css'), /40px/); assert.equal(g(x.hier, 'log', '-1', '--format=%s').trim(), 'Neuesten Stand von GitHub geholt');
});
test('überschreibt nichts, was Git hier nicht kennt, auch nicht aus .gitignore', async () => {
  const x = dreier(); schreib(x.dort, '.gitignore', '.env\nnode_modules\n*.webp\n'); g(x.dort, 'commit', '-qam', 'Bilder nicht mehr'); g(x.dort, 'push', '-q'); await x.git.hole();
  schreib(x.hier, 'bild.webp', 'meins'); schreib(x.dort, 'bild.webp', 'deins'); g(x.dort, 'add', '-f', 'bild.webp'); g(x.dort, 'commit', '-qm', 'doch ein Bild'); g(x.dort, 'push', '-q');
  await assert.rejects(x.git.hole(), /bild\.webp liegt hier schon.*Benenne die Datei um/); assert.equal(lies(x.hier, 'bild.webp'), 'meins');
  fs.renameSync(pfad.join(x.hier, 'bild.webp'), pfad.join(x.hier, 'mein-bild.webp')); assert.equal((await x.git.hole()).neu, 1); assert.equal(lies(x.hier, 'bild.webp'), 'deins'); assert.equal(lies(x.hier, 'mein-bild.webp'), 'meins');
});
test('ohne Netz und ohne Gegenstück auf GitHub: still beim Nachsehen, klar beim Holen', async () => {
  const x = dreier(); g(x.hier, 'remote', 'set-url', 'origin', 'http://127.0.0.1:9/x/y.git'); await x.git.siehNach(); assert.equal((await x.git.stand()).neues, false); await assert.rejects(x.git.hole(), /nicht erreichbar/);
  g(x.hier, 'switch', '-q', '-c', 'nur-hier'); await assert.rejects(x.git.hole(), /liegt nicht auf GitHub/); await x.git.siehNach();
});
test('was Git meldet, bleibt kurz und verständlich: kein Fortschritt, höchstens drei Zeilen', async (t) => {
  const x = dreier(), echt = x.git._git.bind(x.git), was = (rest) => { x.git._git = (a, o) => (a[0] === 'fetch' ? echt(['-c', `alias.klemmt=!printf '%s' "${rest}" >&2; exit 1`, 'klemmt'], o) : echt(a, o)); }; t.after(() => { x.git._git = echt; });
  const fortschritt = Array.from({ length: 101 }, (_, i) => `remote: Counting objects: ${i}% (${i}/100)`).join('\r'); was(`${fortschritt}\nhint: egal\nfatal: etwas ganz Seltenes`); await assert.rejects(x.git.hole(), (e) => e.message === 'fatal: etwas ganz Seltenes');
  for (const m of ["error: cannot open '.git/FETCH_HEAD': No such file or directory", "fatal: Unable to create 'C:/x/.git/index.lock': Permission denied", 'error: insufficient permission for adding an object to repository database .git/objects', "error: could not lock config file .git/config: No such file or directory"]) { was(`${fortschritt}\n${m}`); await assert.rejects(x.git.hole(), (e) => e.art === 'gesperrt' && e.message === 'In diesem Ordner darf Git nichts ändern.', m); }
  // Fehlt nur eine Datei oder kennt GitHub den Rechner nicht, ist das etwas anderes.
  for (const m of ["fatal: could not read Username for 'https://github.com': terminal prompts disabled", 'git@github.com: Permission denied (publickey).']) { was(m); await assert.rejects(x.git.hole(), (e) => !e.art && /GitHub kennt diesen Rechner nicht/.test(e.message), m); }
});
test('speichert auch sehr viele Dateien und nur genau die genannten', async () => {
  const x = dreier(), viele = Array.from({ length: 900 }, (_, i) => `produkt bilder/ein ziemlich langer Name für ein Bild ${i}.txt`); for (const n of viele) schreib(x.hier, n, 'x');
  schreib(x.hier, 'bild [1].txt', 'a'); schreib(x.hier, 'bild 1.txt', 'b'); await x.git.speichere([...viele, 'bild [1].txt'], 'Viele Dateien'); assert.deepEqual((await x.git.stand()).dateien.map((d) => d.datei), ['bild 1.txt']);
});
