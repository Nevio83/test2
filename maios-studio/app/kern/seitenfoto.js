// Fotografiert eine Produktseite des Shops, wie sie auf dem Handy aussieht, für den Stil „Warenkorb-Knopf“.
// Eigener Prozess: Studio --seitenfoto=<auftrag.json> mit { adresse, ziel, ordner, frist }. Ergebnis: <ziel>.jpg und <ziel>.json
// (gleiche Angaben wie Marketing/cgi/spot/seitenfoto.mjs). Geöffnet wird nur der eigene Shop, angeklickt wird nichts.

const { app, BrowserWindow, nativeImage, session } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { folgeEltern } = require('./pfade.js');

const B = 390, DPR = 3;
const auftrag = JSON.parse(fs.readFileSync(process.argv.find((a) => a.startsWith('--seitenfoto=')).slice(13), 'utf8'));
const melde = (d) => process.stdout.write(`@@${JSON.stringify(d)}\n`);
const schluss = (code) => { process.stdout.write('', () => app.exit(code)); setTimeout(() => app.exit(code), 1500); };
const warte = (ms) => new Promise((ja) => setTimeout(ja, ms));

app.setPath('userData', path.join(auftrag.ordner, `profil-${process.pid}`));
folgeEltern(() => app.exit(9));
app.commandLine.appendSwitch('disable-component-update');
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
  const f = new BrowserWindow({
    show: false, width: B, height: 1300, useContentSize: true, frame: false, enableLargerThanScreen: true,
    webPreferences: { offscreen: { deviceScaleFactor: DPR }, sandbox: true, contextIsolation: true, backgroundThrottling: false, spellcheck: false }
  }), w = f.webContents;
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
  const hoch = Math.min(m.hoehe, Math.max(1300, Math.ceil(m.knopf.y + m.knopf.h + 280)));
  f.setContentSize(B, hoch);
  await warte(500);
  await js(RAEUME);
  await js('scrollTo(0, 0); 0');
  await warte(300);
  m = await js(MASS);
  // Eine Farbmarke in der Ecke beweist, dass das Foto den letzten Stand zeigt
  await js(`{ const d = document.createElement('div'); d.style.cssText = 'position:fixed;right:0;bottom:0;width:3px;height:3px;z-index:2147483647;background:rgb(23,143,38)'; document.documentElement.appendChild(d); } 0`);
  let roh = null;
  for (let i = 0; i < 80 && !roh; i++) {
    bild = null;
    w.invalidate();
    await warte(120);
    const g0 = bild && bild.getSize(1);
    if (!g0 || g0.width !== B * DPR || g0.height !== hoch * DPR) continue;
    const r = bild.toBitmap(), e = r.length - 4;
    if (r[e] === 38 && r[e + 1] === 143 && r[e + 2] === 23) roh = r;
  }
  if (!roh) throw new Error('Kein Bild von der Seite.');
  const g = { width: B * DPR, height: hoch * DPR };
  for (let y = g.height - 9; y < g.height; y++) for (let x = g.width - 9; x < g.width; x++) { const q = (y * g.width + g.width - 10) * 4; roh.copyWithin((y * g.width + x) * 4, q, q + 4); }
  fs.writeFileSync(`${auftrag.ziel}.jpg`, nativeImage.createFromBitmap(roh, g).toJPEG(86));
  const px = (o) => o && { x: Math.round(o.x * DPR), y: Math.round(o.y * DPR), w: Math.round(o.w * DPR), h: Math.round(o.h * DPR) };
  fs.writeFileSync(`${auftrag.ziel}.json`, JSON.stringify({
    adresse: auftrag.adresse.replace(/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?/, 'https://maiosshop.com'), breite: g.width, hoehe: g.height, dpr: DPR,
    knopf: px(m.knopf), radius: Math.round(Math.min(m.radius, m.knopf.h / 2) * DPR), knopfText: m.knopfText, name: px(m.name), nameText: m.nameText, preis: px(m.preis), preisText: m.preisText
  }));
  melde({ fertig: true, preis: m.preisText });
}

app.on('window-all-closed', () => {});
app.whenReady().then(los).then(() => schluss(0), (f) => { melde({ fehler: f.message }); schluss(1); });
