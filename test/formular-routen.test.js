/**
 * Kontakt, Widerruf und Retoure: Was die Formulare ausloesen.
 *
 * Meldet der Widerruf Erfolg, obwohl keine Mail rausging, verlaesst sich der
 * Kunde auf eine Erklaerung, die beim Betrieb nie ankam, und niemand merkt es.
 *
 * Geprueft werden die ECHTEN Routen: ausgeschnitten aus server.js und in einem
 * kleinen Express-Server mit einer Mail-Attrappe ausgefuehrt. Es geht nichts raus.
 */
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const express = require('express');

const QUELLE = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
const BETRIEB = 'maioscorporation@gmail.com';
const WIDERRUF = { name: 'Erika Mustermann', email: 'erika@example.org', orderId: 'ORD-1-TEST' };

/** Schneidet `von` (einschliesslich) bis `bis` (ausschliesslich) aus. */
function stueck(quelle, von, bis) {
  const anfang = quelle.indexOf(von);
  const ende = quelle.indexOf(bis, anfang);
  assert.ok(anfang > 0 && ende > anfang, `Nicht mehr so in server.js: ${von}`);
  return quelle.slice(anfang, ende);
}

/** Startet die drei Routen und schickt `anfragen` ([pfad, body]) der Reihe nach. */
async function sende(anfragen, { ausfall = false, quelle = QUELLE } = {}) {
  const post = [];
  const abhaengig = {
    app: express(), stripe: null, cjAPI: null,
    emailService: { sendEmail: async (mail) => {
      if (ausfall) return { success: false, error: 'Attrappe: Versand gestoert' };
      post.push(mail);
      return { success: true };
    } },
    dbOperations: { getOrderByOrderId: async () => null, createReturnRequest: async () => ({ id: 1 }) },
    console: { log() {}, warn() {}, error() {} },
  };
  abhaengig.app.use(express.json());
  const code = stueck(quelle, 'const __rateLimitBuckets', '// Sicherheits-Header')
    + stueck(quelle, '// Eingaben aus den öffentlichen Formularen', '\n// Retoure-Anfrage Endpunkt')
    + stueck(quelle, "app.post('/api/return-request'", '\n});') + '\n});';
  new Function(...Object.keys(abhaengig), code)(...Object.values(abhaengig));

  const server = await new Promise((ok) => { const s = abhaengig.app.listen(0, '127.0.0.1', () => ok(s)); });
  try {
    const antworten = [];
    for (const [pfad, body] of anfragen) {
      const r = await fetch(`http://127.0.0.1:${server.address().port}${pfad}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Connection: 'close' }, body: JSON.stringify(body),
      });
      antworten.push({ status: r.status, ...(await r.json()) });
    }
    return { antworten, post };
  } finally {
    server.close();
  }
}

const HTML = '<img src=x onerror=alert(1)>';
const ANFRAGEN = {
  '/api/contact': { name: HTML, email: 'erika@example.org', message: `Hallo\n${HTML}` },
  '/api/widerruf': { ...WIDERRUF, name: HTML, note: HTML },
  '/api/return-request': { orderId: HTML, email: 'erika@example.org', reason: HTML },
};

test('Widerruf: Betrieb und Kunde bekommen eine Mail', async () => {
  const { antworten, post } = await sende([['/api/widerruf', WIDERRUF]]);
  assert.strictEqual(antworten[0].success, true);
  assert.deepStrictEqual(post.map((m) => m.to), [BETRIEB, WIDERRUF.email]);
  assert.match(post[1].html, /ORD-1-TEST/);
});

test('Widerruf: ohne verschickte Mail gibt es keinen Erfolg', async () => {
  const { antworten } = await sende([['/api/widerruf', WIDERRUF]], { ausfall: true });
  assert.strictEqual(antworten[0].status, 500);
  assert.notStrictEqual(antworten[0].success, true);
});

test('Gegenprobe: Ohne die Prüfung meldete der Widerruf auch dann Erfolg', async () => {
  const quelle = QUELLE.replace(/\n +if \(!anBetrieb\.success\) throw [^\n]+/, '');
  assert.notStrictEqual(quelle, QUELLE);
  const { antworten } = await sende([['/api/widerruf', WIDERRUF]], { ausfall: true, quelle });
  assert.strictEqual(antworten[0].success, true);
});

for (const [pfad, body] of Object.entries(ANFRAGEN)) {
  test(`${pfad}: Eingaben stehen in jeder Mail als Text`, async () => {
    const { antworten, post } = await sende([[pfad, body]]);
    assert.strictEqual(antworten[0].success, true);
    for (const mail of post) {
      assert.ok(!mail.html.includes('<img src=x'), `Eingabe steht als HTML in der Mail an ${mail.to}`);
      assert.ok(mail.html.includes('&lt;img src=x'));
    }
  });

  test(`${pfad}: höchstens fünf Anfragen in 15 Minuten`, async () => {
    const { antworten, post } = await sende(Array.from({ length: 6 }, () => [pfad, body]));
    assert.deepStrictEqual(antworten.map((a) => a.status), [200, 200, 200, 200, 200, 429]);
    assert.ok(post.length <= 10);
  });
}

test('Kurse: Zwischenspeicher leeren geht nur angemeldet', () => {
  assert.match(QUELLE, /app\.post\('\/api\/exchange-rates\/clear-cache', requireSameOrigin, requireAdminAuth,/);
});
