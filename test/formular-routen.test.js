/**
 * Widerruf, Kontakt und Retoure: Was die Formulare ausloesen.
 *
 * Meldet der Widerruf Erfolg, obwohl keine Mail rausging, verlaesst sich der
 * Kunde auf eine Erklaerung, die beim Betrieb nie ankam, und niemand merkt es.
 * Vorgeschrieben ist ausserdem, was die Eingangsbestaetigung enthaelt: Inhalt
 * der Erklaerung, Datum und Uhrzeit (§ 356a BGB).
 *
 * Geprueft werden die ECHTEN Routen: ausgeschnitten aus server.js und in einem
 * kleinen Express-Server mit einer Mail-Attrappe ausgefuehrt. Es geht nichts raus.
 */
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const express = require('express');
const { escHtml, felder } = require('../mail-look');

const lies = (datei) => fs.readFileSync(path.join(__dirname, '..', datei), 'utf8');
const QUELLE = lies('server.js');
const BETRIEB = 'maioscorporation@gmail.com';
const WIDERRUF = { name: 'Erika Mustermann', email: 'erika@example.org', orderId: 'ORD-1-TEST', note: 'nur das Ladepad' };

/** Schneidet `von` (einschliesslich) bis `bis` (ausschliesslich) aus. */
function stueck(quelle, von, bis) {
  const anfang = quelle.indexOf(von);
  const ende = quelle.indexOf(bis, anfang);
  assert.ok(anfang > 0 && ende > anfang, `Nicht mehr so in server.js: ${von}`);
  return quelle.slice(anfang, ende);
}

/**
 * Startet die drei Routen und schickt `anfragen` ([pfad, body, kopfzeilen]) der Reihe nach.
 * `mailAusfall(mail)`: welche Mails scheitern.
 */
async function sende(anfragen, { mailAusfall = () => false, quelle = QUELLE, bestellung = null } = {}) {
  const post = [];
  const alarm = [];
  const abhaengig = {
    app: express(), escHtml, felder, stripe: null, cjAPI: null,
    EMAIL_RE: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
    asyncSafe: (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next),
    emailService: { sendEmail: async (mail) => {
      if (mailAusfall(mail)) return { success: false, error: 'Attrappe: Versand gestoert' };
      post.push(mail);
      return { success: true };
    } },
    sendOpsAlert: async (betreff, html) => { alarm.push({ betreff, html }); return true; },
    dbOperations: { getOrderByOrderId: async () => bestellung, createReturnRequest: async () => ({ id: 1 }) },
    console: { log() {}, warn() {}, error() {} },
  };
  abhaengig.app.use(express.json());
  const code = stueck(quelle, 'const __rateLimitBuckets', '// Sicherheits-Header')
    + stueck(quelle, '// Kurze Formularfelder', '\n// Retoure-Anfrage Endpunkt')
    + stueck(quelle, "app.post('/api/return-request'", '\n});') + '\n});';
  new Function(...Object.keys(abhaengig), code)(...Object.values(abhaengig));

  const server = await new Promise((ok) => { const s = abhaengig.app.listen(0, '127.0.0.1', () => ok(s)); });
  try {
    const antworten = [];
    for (const [pfad, body, kopf = {}] of anfragen) {
      const r = await fetch(`http://127.0.0.1:${server.address().port}${pfad}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Connection: 'close', ...kopf }, body: JSON.stringify(body),
      });
      antworten.push({ status: r.status, ...(await r.json()) });
    }
    return { antworten, post, alarm };
  } finally {
    server.close();
  }
}

test('Widerruf: erst der Betrieb, dann die Eingangsbestaetigung mit Inhalt, Datum und Uhrzeit', async () => {
  const { antworten: [a], post, alarm } = await sende([['/api/widerruf', WIDERRUF]]);
  assert.equal(a.status, 200);
  assert.match(a.eingegangen, /^\d{1,2}\. \p{L}+ \d{4} um \d{2}:\d{2}$/u);
  assert.equal(a.bestaetigt, true);
  assert.deepEqual(post.map((m) => m.to), [BETRIEB, WIDERRUF.email]);
  for (const mail of post) {
    for (const teil of [...Object.values(WIDERRUF), 'Widerruf des Vertrags', `${a.eingegangen} Uhr`]) {
      assert.ok(mail.html.includes(teil), `In der Mail an ${mail.to} fehlt: ${teil}`);
    }
  }
  assert.equal(post[0].replyTo, WIDERRUF.email, 'Eine Antwort soll beim Kunden landen.');
  assert.deepEqual(alarm, []);
});

test('Widerruf ohne Artikelangabe meint die ganze Bestellung, und das steht auch da', async () => {
  const { post } = await sende([['/api/widerruf', { ...WIDERRUF, note: ' ' }]]);
  assert.ok(post[1].html.includes('Ganze Bestellung'));
});

test('kommt der Widerruf nicht beim Betrieb an, meldet die Route einen Fehler', async () => {
  const { antworten: [a], post } = await sende([['/api/widerruf', WIDERRUF]], { mailAusfall: (m) => m.to === BETRIEB });
  assert.equal(a.status, 502);
  assert.ok(!a.success);
  assert.deepEqual(post, [], 'Auch keine Bestaetigung an den Kunden: Es ist ja nichts angekommen.');
});

test('kommt nur die Bestaetigung nicht raus, erfahren es Kunde und Betrieb', async () => {
  const { antworten: [a], alarm } = await sende([['/api/widerruf', WIDERRUF]], { mailAusfall: (m) => m.to !== BETRIEB });
  assert.equal(a.status, 200, 'Der Widerruf selbst ist angekommen.');
  assert.equal(a.bestaetigt, false);
  assert.equal(alarm.length, 1);
  for (const teil of [WIDERRUF.orderId, WIDERRUF.email, a.eingegangen]) assert.ok(alarm[0].html.includes(teil), `Zum Nachholen fehlt: ${teil}`);
});

test('unvollstaendige Angaben: Hinweis statt Versand', async () => {
  const { antworten, post } = await sende([
    ['/api/widerruf', { ...WIDERRUF, name: '  ' }],
    ['/api/widerruf', { ...WIDERRUF, email: 'erika' }],
    ['/api/widerruf', { ...WIDERRUF, orderId: null }],
    ['/api/contact', { name: 'Erika', email: 'erika@example.org' }],
    ['/api/return-request', { orderId: 'ORD-1' }],
  ]);
  assert.deepEqual(antworten.map((a) => a.status), [400, 400, 400, 400, 400]);
  for (const a of antworten) assert.match(a.error, /^Bitte /, 'Dieser Satz steht so neben dem Formular.');
  assert.deepEqual(post, []);
});

test('Eingaben stehen in allen Mails als Text', async () => {
  const x = '<b>x</b>';
  const bestellung = { customer_email: `${x}@example.org`, customer_name: x, created_at: '2026-12-01', total_amount: 29.9, order_status: x };
  const { antworten, post } = await sende([
    ['/api/widerruf', { name: x, email: `${x}@example.org`, orderId: x, note: x }],
    ['/api/contact', { name: x, email: `${x}@example.org`, message: `${x}\nzweite Zeile` }],
    ['/api/return-request', { orderId: x, email: `${x}@example.org`, reason: x }],
  ], { bestellung });
  assert.deepEqual(antworten.map((a) => a.status), [200, 200, 200]);
  assert.equal(post.length, 4);
  for (const mail of post) {
    assert.ok(!mail.html.includes(x), `Ungeschuetzt in: ${mail.subject}`);
    assert.ok(mail.html.includes(escHtml(x)), 'Die Eingabe fehlt ganz, die Pruefung waere wertlos.');
  }
  assert.ok(post[2].html.includes('<br>zweite Zeile'), 'Absaetze einer Nachricht bleiben erhalten.');
});

test('nach fuenf Sendungen in 15 Minuten ist Pause, je Besucher', async () => {
  for (const [pfad, body] of [['/api/widerruf', WIDERRUF], ['/api/contact', { ...WIDERRUF, message: 'Hallo' }], ['/api/return-request', WIDERRUF]]) {
    const von = (ip) => [pfad, body, { 'cf-connecting-ip': ip }];
    const { antworten } = await sende([...Array(6).fill(von('192.0.2.1')), von('192.0.2.2')]);
    assert.deepEqual(antworten.map((a) => a.status), [200, 200, 200, 200, 200, 429, 200], pfad);
    assert.match(antworten[5].error, /Zu viele Anfragen/);
  }
});

test('Verwaltung bleibt hinter der Anmeldung: Kurs-Zwischenspeicher leeren', () => {
  assert.match(QUELLE, /app\.post\('\/api\/exchange-rates\/clear-cache', requireSameOrigin, requireAdminAuth,/);
});

test('die Seite: vorgeschriebene Beschriftung, Felder wie die Route, keine Huerde vor dem Absenden', () => {
  const html = lies('infos/widerruf.html');
  const form = /<form id="widerrufForm"[\s\S]*?<\/form>/.exec(html)[0];
  assert.match(form, /<button type="submit"[^>]*>Widerruf bestätigen<\/button>/);
  assert.match(lies('widerruf-button.js'), /createTextNode\('Vertrag widerrufen'\)/);
  assert.deepEqual([...form.matchAll(/<input[^>]*\bname="(\w+)"/g)].map((m) => m[1]).sort(), Object.keys(WIDERRUF).sort());
  // Mehr als Name, Bestellung und E-Mail darf das Formular nicht verlangen.
  const pflicht = [...form.matchAll(/<input[^>]*\brequired\b[^>]*>/g)].map((m) => /\bname="(\w+)"/.exec(m[0])[1]);
  assert.deepEqual(pflicht.sort(), ['email', 'name', 'orderId']);
});

test('GEGENPROBE: ohne die Pruefung des Versands haette der Kunde "eingegangen" gelesen', async () => {
  const alt = QUELLE.replace("if (!anBetrieb.success) return res.status(502).json({ error: 'Der Widerruf konnte nicht gesendet werden.' });", '');
  assert.notEqual(alt, QUELLE, 'Gegenprobe wertlos.');
  const { antworten: [a] } = await sende([['/api/widerruf', WIDERRUF]], { quelle: alt, mailAusfall: () => true });
  assert.equal(a.status, 200);
  assert.equal(a.success, true);
});
