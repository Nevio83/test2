/**
 * Zugang zu /api/receipt: Ohne Anmeldung geht nur das Anlegen nach der Kasse.
 *
 * Geprueft wird die ECHTE Zugangsregel, ausgeschnitten aus server.js und in
 * einem kleinen Express-Server ausgefuehrt. Alle /api/receipt-Routen aus
 * server.js werden dafuer eingesammelt, auch kuenftige.
 */
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const http = require('http');
const path = require('path');
const express = require('express');

const QUELLE = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8').replace(/\r\n/g, '\n');
const OFFEN = ['POST /api/receipt/create'];

const ROUTEN = [...QUELLE.matchAll(/^app\.(get|post|put|patch|delete)\('(\/api\/receipt\/[^']+)'/gm)]
  .map((m) => ({ methode: m[1].toUpperCase(), pfad: m[2] }));

function zugangsregel(quelle) {
  const start = quelle.indexOf("app.use('/api/receipt', ");
  const ende = quelle.indexOf('\n});', start);
  assert.ok(start > 0 && ende > start, 'Zugangsregel fuer /api/receipt nicht gefunden');
  return quelle.slice(start, ende + 4);
}

/** http statt fetch: fetch wuerde "/../" schon vor dem Absenden aufloesen. */
function status(port, methode, pfad) {
  return new Promise((ok, fehler) => {
    http.request({ host: '127.0.0.1', port, method: methode, path: pfad, agent: false }, (res) => {
      res.resume();
      ok(res.statusCode);
    }).on('error', fehler).end();
  });
}

/**
 * Welche Anfragen erreichen ohne Anmeldung eine der echten Adressen?
 * 401 = Anmeldung verlangt, 404 = keine Route, 200 = durchgekommen.
 */
async function ohneAnmeldungErreichbar(regel, anfragen) {
  const app = express();
  const requireAdminAuth = (req, res) => res.status(401).end();
  new Function('app', 'requireAdminAuth', regel)(app, requireAdminAuth);
  for (const { methode, pfad } of ROUTEN) app[methode.toLowerCase()](pfad, (req, res) => res.status(200).end());
  const server = await new Promise((ok) => { const s = app.listen(0, '127.0.0.1', () => ok(s)); });
  try {
    const durch = [];
    for (const { methode, pfad } of anfragen) {
      const code = await status(server.address().port, methode, pfad.replace(/:\w+/g, 'ORD-1-TEST'));
      if (code === 200) durch.push(`${methode} ${pfad}`);
    }
    return durch;
  } finally {
    server.close();
  }
}

test('ohne Anmeldung ist nur POST /api/receipt/create erreichbar', async () => {
  assert.ok(ROUTEN.length >= 8, `nur ${ROUTEN.length} Routen gefunden`);
  assert.deepStrictEqual(await ohneAnmeldungErreichbar(zugangsregel(QUELLE), ROUTEN), OFFEN);
});

test('andere Schreibweisen der Adresse umgehen die Anmeldung nicht', async () => {
  const varianten = [
    '/api/receipt/order/:id/', '/api/receipt/order/:id?x=/api/receipt/create', '/API/Receipt/Order/:id',
    '/api/receipt//order/:id', '/api/receipt/%6Frder/:id', '/api/receipt/create/../order/:id', '//api/receipt/order/:id',
  ].map((pfad) => ({ methode: 'GET', pfad }));
  varianten.push({ methode: 'HEAD', pfad: '/api/receipt/order/:id' });
  assert.deepStrictEqual(await ohneAnmeldungErreichbar(zugangsregel(QUELLE), varianten), []);
});

test('die Zugangsregel steht vor allen /api/receipt-Routen', () => {
  assert.ok(QUELLE.indexOf("app.use('/api/receipt', ") < QUELLE.search(/^app\.\w+\('\/api\/receipt\//m));
});

test('GEGENPROBE: eine zusaetzlich freigegebene Route faellt auf', async () => {
  const regel = zugangsregel(QUELLE);
  const locker = regel.replace('const isPublic = ',
    "const isPublic = (req.method === 'GET' && /^\\/api\\/receipt\\/order\\/[^/]+\\/?$/.test(path0)) || ");
  assert.notStrictEqual(locker, regel, 'Die Gegenprobe hat nichts veraendert');
  assert.deepStrictEqual((await ohneAnmeldungErreichbar(locker, ROUTEN)).sort(),
    ['GET /api/receipt/order/:orderId', ...OFFEN]);
});
