/**
 * Hinweis der EU zur gesetzlichen Gewährleistung
 * (Durchführungsverordnung (EU) 2025/1960).
 *
 * Er muss vor dem Kauf ganz und ohne Klick zu sehen sein, gehört in die
 * Bestellbestätigung und darf nicht verändert werden. Fehlt er, fällt das im
 * Alltag niemandem auf: Der Shop läuft, nur der Hinweis ist weg. Und ein Bild,
 * das der Server unterwegs kleiner rechnet oder umwandelt, sieht fast genauso
 * aus wie die Vorlage.
 */
const { test } = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const WURZEL = path.join(__dirname, '..');
const lies = (rel) => fs.readFileSync(path.join(WURZEL, rel), 'utf8');
const summe = (daten) => crypto.createHash('sha256').update(daten).digest('hex');

const BILD = 'images/eu-gewaehrleistung-de.jpg';
// Deutsche Farbfassung (RGB) der EU, geladen am 24.12.2026 von europa.eu/youreurope
const VORLAGE = '00e2b5ecc4f86bed59cc1ead77db7e98a318f264df97d77a01b5a160dee93138';
const LINK = 'https://europa.eu/youreurope/garantien';   // dasselbe Ziel wie der QR-Code

test('das Bild ist Byte für Byte die Vorlage der EU', () => {
  assert.equal(summe(fs.readFileSync(path.join(WURZEL, BILD))), VORLAGE);
});

/** Ruft die echte Bildroute aus server.js auf. Ergebnis: ausgelieferte Datei oder 'Original'. */
async function geliefert(quelle, pfad, breite) {
  const anfang = quelle.indexOf('app.get(/\\.(jpe?g|png)$/i');
  const ende = quelle.indexOf('\n});', anfang);
  assert.ok(anfang > 0 && ende > anfang, 'Die Bildroute steht nicht mehr so in server.js');
  let route;
  const abhaengig = {
    app: { get: (_, fn) => { route = fn; } }, path, __dirname: WURZEL, BILD_BREITEN: [160, 320, 480, 640],
    fs: { existsSync: () => true }, ensureImageVariant: async () => true,
  };
  new Function(...Object.keys(abhaengig), quelle.slice(anfang, ende) + '\n});')(...Object.values(abhaengig));
  return new Promise((ok) => {
    route({ path: pfad, headers: { accept: 'image/webp,*/*' }, query: breite ? { w: breite } : {} },
      { set() {}, sendFile: (datei) => ok(path.basename(datei)) }, () => ok('Original'));
  });
}

test('der Server liefert die Vorlage unverändert aus, auch wenn WebP oder eine Breite verlangt wird', async () => {
  const server = lies('server.js');
  assert.equal(await geliefert(server, `/${BILD}`), 'Original');
  assert.equal(await geliefert(server, `/${BILD}`, '320'), 'Original');

  // GEGENPROBE: Jedes andere Bild wird umgewandelt, und ohne die Ausnahme auch dieses
  assert.equal(await geliefert(server, '/images/nacht-82.jpg', '320'), 'nacht-82-320.webp');
  const ohne = server.replace(/\n.*req\.path === '\/images\/eu-gewaehrleistung-de\.jpg'.*\n/, '\n');
  assert.equal(await geliefert(ohne, `/${BILD}`), 'eu-gewaehrleistung-de.webp');
});

/** Was im Warenkorb nicht stimmt. Leer heißt: Der Hinweis ist bei jeder Breite offen zu sehen, am Handy vor dem Kaufknopf. */
function maengelImWarenkorb(js, html) {
  const maengel = [];
  const hinweis = (js.match(/const GEWAEHR_HINWEIS = `([\s\S]*?)`;/) || [])[1] || '';
  const [breite, hoehe] = [/width="(\d+)"/, /height="(\d+)"/].map((r) => Number((hinweis.match(r) || [])[1]));
  if (!hinweis.includes(`src="${BILD}"`)) maengel.push('Bild fehlt oder wird verkleinert abgerufen');
  if (breite !== 880 || hoehe !== 1199) maengel.push('Seitenverhältnis stimmt nicht');
  if (!hinweis.includes(`href="${LINK}"`)) maengel.push('Link zur EU fehlt');
  if (!/href="infos\/gewaehrleistung\.html"/.test(hinweis)) maengel.push('Weg zur Textfassung fehlt');

  const korb = js.slice(js.indexOf('function vollerWarenkorb('), js.indexOf('function gespeichertes('));
  for (const klasse of ['gewaehr-schmal', 'gewaehr-breit']) {
    const block = (korb.match(new RegExp(`<(div|section) class="[^"]*\\b${klasse}"[^>]*>[\\s\\S]*?\\$\\{GEWAEHR_HINWEIS\\}[\\s\\S]*?</\\1>`)) || [])[0] || '';
    if (!block) maengel.push(`${klasse} fehlt`);
    if (/<details|<dialog|\bhidden\b/.test(block)) maengel.push(`${klasse} ist erst nach einem Klick zu sehen`);
  }
  if (!(korb.indexOf('gewaehr-schmal') < korb.indexOf('id="submit-button"'))) maengel.push('am Handy steht er unter dem Kaufknopf');

  // Unter 900 px ist nur die schmale Fassung da, ab 900 px nur die breite
  const stil = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  const ab900 = stil.slice(stil.lastIndexOf('@media (min-width: 900px)'));
  const immer = stil.slice(0, stil.length - ab900.length);
  if (!/\.gewaehr-breit \{ display: none; \}/.test(immer) || /\.gewaehr-schmal \{[^}]*display: none/.test(immer)) maengel.push('am Handy nicht genau einmal zu sehen');
  if (!/\.gewaehr-schmal \{ display: none; \}/.test(ab900) || !/\.gewaehr-breit \{ display: block;/.test(ab900)) maengel.push('am Computer nicht genau einmal zu sehen');
  return maengel;
}

test('im Warenkorb steht der Hinweis offen da, am Handy vor dem Kaufknopf', () => {
  assert.deepStrictEqual(maengelImWarenkorb(lies('cart.js'), lies('cart.html')), []);
});

test('GEGENPROBE: zugeklappt, unter dem Knopf, verkleinert oder am Computer unsichtbar fällt auf', () => {
  const js = lies('cart.js');
  const html = lies('cart.html');
  const schmal = js.match(/ *<div class="kasse-teil gewaehr-schmal">[\s\S]*?<\/div>\n/)[0];
  const pruefe = (fassung, erwartet, seite = html) => assert.ok(maengelImWarenkorb(fassung, seite).includes(erwartet), `Nicht bemerkt: ${erwartet}`);
  pruefe(js.replace(schmal, schmal.replace('${GEWAEHR_HINWEIS}', '<details><summary>x</summary>${GEWAEHR_HINWEIS}</details>')), 'gewaehr-schmal ist erst nach einem Klick zu sehen');
  pruefe(js.replace(schmal, '').replace('                </form>', `${schmal}                </form>`), 'am Handy steht er unter dem Kaufknopf');
  pruefe(js.replace(`src="${BILD}"`, `src="${BILD}?w=320"`), 'Bild fehlt oder wird verkleinert abgerufen');
  pruefe(js, 'am Computer nicht genau einmal zu sehen', html.replace('.gewaehr-breit { display: block;', '.gewaehr-breit {'));
});

test('die Bestellbestätigung trägt das Bild in sich, nicht nur einen Link', async () => {
  const dienst = require('../resend-service');
  const post = [];
  const echt = dienst.resend;
  dienst.resend = { emails: { send: async (mail) => { post.push(mail); return { data: { id: 'x' }, error: null }; } } };
  try {
    await dienst.sendOrderConfirmation({
      order_id: 'ORD-TEST', receipt_number: 'RE-000001', created_at: new Date(), customer_email: 'a@example.org', customer_name: 'A',
      items: [{ product_id: 65, product_name: 'Ladepad', quantity: 1, total_price: 20.99 }], total_amount: 20.99, shipping_address: '{}',
    });
  } finally {
    dienst.resend = echt;
  }
  const [mail] = post;
  const [anhang] = mail.attachments;
  assert.ok(mail.html.includes(`src="cid:${anhang.contentId}"`), 'Das Bild hängt an, wird in der Mail aber nicht gezeigt.');
  assert.equal(summe(Buffer.from(anhang.content, 'base64')), VORLAGE);
  assert.ok(mail.html.includes(`href="${LINK}"`));
  assert.ok(mail.html.indexOf('cid:') < mail.html.indexOf('Widerrufsbelehrung'), 'Der Hinweis soll hervorgehoben sein, nicht hinter den langen Texten stehen.');
  assert.ok(Buffer.byteLength(mail.html) < 100 * 1024, 'Gmail schneidet Mails ab rund 102 KB ab, dann fehlt das Ende der AGB.');
});

test('die eigene Seite zeigt Bild und Textfassung, jede Kundenseite verlinkt sie im Fuß, die AGB auch', () => {
  const seite = lies('infos/gewaehrleistung.html');
  assert.ok(seite.includes(`<img src="/${BILD}" width="880" height="1199"`));
  assert.ok(seite.includes(`href="${LINK}"`));
  const text = seite.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
  for (const satz of [
    'Mindestens zwei Jahre gesetzliche Gewährleistung der Vertragsmäßigkeit für Waren, die in der Europäischen Union verkauft werden.',
    'Verkäufer haften für jede Vertragswidrigkeit, die zum Zeitpunkt der Lieferung der Waren bestand',
    'kostenlose Nachbesserung oder kostenlose Ersatzlieferung,',
    'in bestimmten Fällen eine Preisminderung oder eine vollständige Erstattung des Kaufpreises.',
    'Für gebrauchte Waren kann ein kürzerer Zeitraum gelten, jedoch nicht weniger als ein Jahr.',
    'Melden Sie dem Verkäufer das Problem so bald wie möglich.',
  ]) assert.ok(text.includes(satz), `Fehlt in der Textfassung: ${satz}`);

  const seiten = ['.', 'infos', 'produkte'].flatMap((ordner) => fs.readdirSync(path.join(WURZEL, ordner))
    .filter((f) => f.endsWith('.html')).map((f) => path.join(ordner, f)))
    .filter((f) => lies(f).includes('class="m-fuss"'));
  assert.ok(seiten.length >= 80, `nur ${seiten.length} Kundenseiten gefunden`);
  assert.deepStrictEqual(seiten.filter((f) => !lies(f).includes('<li><a href="/infos/gewaehrleistung.html">')), []);
  assert.ok(lies('infos/agb.html').includes('href="gewaehrleistung.html"'));
});
