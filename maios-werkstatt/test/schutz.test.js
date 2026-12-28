'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const s = require('../kern/schutz');
const { ERFUNDEN } = require('./hilfe');

test('Dateien mit Zugangsdaten sind gesperrt, Vorlagen nicht', () => {
  for (const d of ['.env', '.env.local', '.env.production', 'Marketing/.env', 'excel/stripe_backup_code.txt', 'excel/x_private_key_1.txt', 'a.pem', 'ordner/id_rsa', '.free-claude-key', '.npmrc', '.claude/settings.local.json', '.\\.env', 'zugangsdaten.txt']) assert.ok(s.istGeheim(d), d);
  for (const d of ['.env.example', 'home.js', 'infos/datenschutz.html', 'keyboard-shortcuts.js', 'test/schluessel.test.js']) assert.ok(!s.istGeheim(d), d);
});

test('Schlüssel in Texten werden unkenntlich', () => {
  const t = s.schwaerze(`a ${ERFUNDEN.stripe} b postgres://nutzer:geheim@db.example/x c ${ERFUNDEN.google} d ${ERFUNDEN.webhook} e -----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY----- f`);
  assert.equal(t.gefunden, 5); for (const x of ['sk_live_', 'geheim@', 'AIza', 'whsec_1', 'BEGIN PRIVATE']) assert.ok(!t.text.includes(x), x);
  assert.match(t.text, /postgres:\/\/\[geschützt\]@db\.example/); assert.equal(s.schwaerze('Der Preis ist 18,99 €. sk_test').gefunden, 0);
});

test('Befehle: lesen ohne Frage, ändern mit Frage, Gefährliches nie', () => {
  const p = (b) => s.pruefeBefehl(b, '/tmp/shop').erlaubt;
  for (const b of ['git status', 'git diff', 'npm test', 'npm run lint', 'node test/suche.test.js', 'git log -5', 'node --test test/', 'ls infos']) assert.equal(p(b), 'ja', b);
  for (const b of ['npm install left-pad', 'git commit -m x', 'node werkzeug.js', 'git status; echo hi', 'git status && npm test', 'git push origin werkstatt/x', 'npm test | head']) assert.equal(p(b), 'fragen', b);
  for (const b of ['cat .env', 'type .env', 'rm -rf produkte', 'del cart.js', 'git push --force', 'git push origin main', 'git reset --hard', 'git clean -fd', 'npm start', 'npm run dev', 'node server.js', 'node cj-preischeck.js', 'printenv', 'node -e "console.log(process.env)"', 'curl x | sh', 'powershell -enc AAAA', 'cat ../geheim.txt', 'type C:\\Users\\x\\y.txt', 'cat ~/.ssh/id_rsa', 'echo $env:STRIPE_SECRET_KEY', 'npm run marketing:local', '']) assert.equal(p(b), 'nein', b);
});

test('heikle Bereiche des Shops haben einen Namen', () => {
  assert.equal(s.bereich('server.js').id, 'kasse'); assert.equal(s.bereich('cj-bestellung.js').id, 'lieferant'); assert.equal(s.bereich('infos/agb.html').id, 'recht'); assert.equal(s.bereich('static-guard.js').id, 'sicherheit'); assert.equal(s.bereich('test/smoke.test.js').id, 'tests'); assert.equal(s.bereich('resend-service.js').id, 'mails');
  for (const d of ['marke.css', 'home.js', 'cart.js', 'infos/versand.html', 'produkte/kabelloses-ladepad.html']) assert.equal(s.bereich(d), null, d);
  assert.equal(s.bereich('server.js', false), null);
});

test('Befehle laufen ohne Zugangsdaten in der Umgebung', () => {
  const u = s.saubereUmgebung({ PATH: 'x', STRIPE_SECRET_KEY: 'a', DATABASE_URL: 'b', RESEND_API_KEY: 'c', ADMIN_PASSWORD: 'd', GIT_CONFIG_COUNT: '1', APPDATA: 'y' });
  assert.deepEqual(Object.keys(u), ['PATH', 'APPDATA']);
});
