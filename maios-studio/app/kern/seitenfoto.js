// Fotografiert eine Produktseite des Shops, wie sie auf dem Handy aussieht, für den Stil „Warenkorb-Knopf“.
// Eigener Prozess: Studio --seitenfoto=<auftrag.json> mit { adresse, ziel, ordner, frist }. Ergebnis: <ziel>.jpg und <ziel>.json
// (gleiche Angaben wie Marketing/cgi/spot/seitenfoto.mjs). Geöffnet wird nur der eigene Shop, angeklickt wird nichts.

const { app, nativeImage, session } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { folgeEltern } = require('./pfade.js');
const { unsichtbar, passe, ausschnitt, markenStil, markenFarben, zeigt, verdecke } = require('./fenster.js');

const B = 390, DPR = 3, TEILER = 3, MARKE = [23, 143, 38], KANTE = 3;
const auftrag = JSON.parse(fs.readFileSync(process.argv.find((a) => a.startsWith('--seitenfoto=')).slice(13), 'utf8'));
const melde = (d) => process.stdout.write(`@@${JSON.stringify(d)}\n`);
const schluss = (code) => { process.stdout.write('', () => app.exit(code)); setTimeout(() => app.exit(code), 1500); };
const warte = (ms) => new Promise((ja) => setTimeout(ja, ms));

app.setPath('userData', path.join(auftrag.ordner, `profil-${process.pid}`));
folgeEltern(() => app.exit(9));
app.commandLine.appendSwitch('disable-component-update');
app.commandLine.appendSwitch('disable-checker-imaging');
app.disableHardwareAcceleration();

const erlaubt = (url) => { const u = new URL(url); return /^(www\.)?maiosshop\.com$/.test(u.hostname) || /^(localhost|127\.0\.0\.1)$/.test(u.hostname) || u.hostname === 'cdn.jsdelivr.net' || /^(data|blob|devtools):$/.test(u.protocol); };

/** Schwebendes ausblenden: Hinweise, Fenster und Leisten, die auf dem Foto stören. Die Kopfzeile bleibt. */
const RAEUME = `(() => { document.querySelectorAll('body *').forEach((e) => { const c = getComputedStyle(e);
  if ((c.position === 'fixed' || c.position === 'sticky') && e.getBoundingClientRect().top > 150) e.style.setProperty('display', 'none', 'important'); });
  document.querySelectorAll('dialog[open],[role=dialog]').forEach((e) => e.style.setProperty('display', 'none', 'important'));
  document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden'; })(); 0`;

const MASS = `(() => {
  const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height }; };
  const da = (e) => { const b = e.getBoundingClientRect(); return b.width > 20 && b.height > 14 && getComputedStyle(e).visibility !== 'hidden'; };
  const rein = (e) => e.textContent.replace(/\\s+/g, ' ').trim();
  const knopf = [...document.querySelectorAll('button,a,[role=button]')].filter(da).find((e) => /in den warenkorb/i.test(rein(e)));
  const name = document.querySelector('h1');
  const preis = [...document.querySelectorAll('main *, body *')].filter((e) => !e.children.length && da(e)).find((e) => /^(€\\s*)?\\d+[.,]\\d\\d(\\s*€)?$/.test(rein(e)));
  return { knopf: r(knopf), radius: knopf ? parseFloat(getComputedStyle(knopf).borderTopLeftRadius) || 0 : 0, knopfText: knopf ? rein(knopf) : null, name: r(name), nameText: name ? rein(name) : null, preis: r(preis), preisText: preis ? rein(preis) : null, hoehe: document.documentElement.scrollHeight };
})()`;

async function los() {
  session.defaultSession.setSpellCheckerEnabled(false);
  session.defaultSession.setPermissionRequestHandler((_w, _r, zurueck) => zurueck(false));
  session.defaultSession.webRequest.onBeforeRequest((d, weiter) => { let ok = false; try { ok = erlaubt(d.url); } catch { /* keine Adresse */ } weiter({ cancel: !ok }); });
  if (!erlaubt(auftrag.adresse)) throw new Error('Nur die eigene Seite.');
  const glatt = (h) => Math.ceil(h / TEILER) * TEILER, f = unsichtbar(B, glatt(1300), { dpr: DPR, teiler: TEILER }), w = f.webContents;
  let bild = null;
  w.setFrameRate(30);
  w.on('paint', (_e, _r, b) => { bild = b; });
  w.setWindowOpenHandler(() => ({ action: 'deny' }));
  // Hinweis auf Cookies und Newsletter gar nicht erst zeigen; ohne Antwort zählt der Shop auch keinen Besuch
  w.on('dom-ready', () => w.insertCSS('::-webkit-scrollbar{display:none!important}[class*="cookie"],[id*="cookie"],[class*="newsletter"],[id*="newsletter"],[class*="consent"],[id*="consent"]{display:none!important}').catch(() => {}));
  const js = (t) => w.executeJavaScript(t, true), ab = Date.now(), frist = auftrag.frist || 75000;
  w.loadURL(auftrag.adresse, { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' }).catch(() => {});
  for (;;) {                                                       // der kostenlose Server darf eine Minute zum Aufwachen brauchen
    await warte(300);
    if (await js('document.readyState === "complete" && !!document.querySelector("h1") && document.body.innerText.length > 200').catch(() => false)) break;
    if (Date.now() - ab > frist) throw new Error('Die Seite lädt nicht.');
  }
  await warte(1500);
  await js('(async () => { for (let y = 0; y < 2400; y += 400) { scrollTo(0, y); await new Promise((j) => setTimeout(j, 120)); } scrollTo(0, 0); await document.fonts.ready; await Promise.all([...document.images].filter((i) => !i.complete).map((i) => new Promise((j) => { i.onload = i.onerror = j; setTimeout(j, 4000); }))); })(); 0');
  await js(RAEUME);
  let m = await js(MASS);
  if (!m.knopf) throw new Error('Auf der Seite gibt es keinen Warenkorb-Knopf.');
  const hoch = glatt(Math.min(m.hoehe, Math.max(1300, Math.ceil(m.knopf.y + m.knopf.h + 280)))), g = { width: B * DPR, height: hoch * DPR };
  passe(f, B / TEILER, hoch / TEILER);
  await warte(500);
  await js(RAEUME);
  await js('scrollTo(0, 0); 0');
  await warte(300);
  m = await js(MASS);
  // Eine Farbmarke in der Ecke beweist, dass das Foto den letzten Stand zeigt
  const [farbe, gegen] = markenFarben(MARKE);
  await js(`{ const d = document.createElement('div'); d.style.cssText = '${markenStil(B, hoch, KANTE)};background:${farbe};border-color:${gegen}'; document.documentElement.appendChild(d); } 0`);
  let roh = null;
  for (let i = 0; i < 80 && !roh; i++) {
    bild = null;
    w.invalidate();
    await warte(120);
    const r = bild && ausschnitt(bild, g.width, g.height);
    if (r && zeigt(r, KANTE * DPR, MARKE)) roh = r;
  }
  if (!roh) throw new Error('Kein Bild von der Seite.');
  fs.writeFileSync(`${auftrag.ziel}.jpg`, nativeImage.createFromBitmap(verdecke(roh, g.width, g.height, KANTE * DPR), g).toJPEG(86));
  const px = (o) => o && { x: Math.round(o.x * DPR), y: Math.round(o.y * DPR), w: Math.round(o.w * DPR), h: Math.round(o.h * DPR) };
  fs.writeFileSync(`${auftrag.ziel}.json`, JSON.stringify({
    adresse: auftrag.adresse.replace(/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?/, 'https://maiosshop.com'), breite: g.width, hoehe: g.height, dpr: DPR,
    knopf: px(m.knopf), radius: Math.round(Math.min(m.radius, m.knopf.h / 2) * DPR), knopfText: m.knopfText, name: px(m.name), nameText: m.nameText, preis: px(m.preis), preisText: m.preisText
  }));
  melde({ fertig: true, preis: m.preisText });
}

app.on('window-all-closed', () => {});
app.whenReady().then(los).then(() => schluss(0), (f) => { melde({ fehler: f.message }); schluss(1); });
