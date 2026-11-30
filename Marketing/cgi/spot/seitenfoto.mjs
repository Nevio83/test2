// Seitenfoto: echte Seite von maiosshop.com wie auf dem Handy fotografieren – für die Vorlage „Knopf“ (knopf.html).
//
//   node Marketing/cgi/spot/seitenfoto.mjs https://maiosshop.com/produkte/mini-massagepistole.html --aus Marketing/cgi/spot/assets/58/seite
//   Optionen: --breite 390 --hoehe 844 --dpr 3   (iPhone-Maß, 3× → 1170 px breit, scharf auf 1080)
//             --knopf "In den Warenkorb"          Text des Knopfs, dessen Lage gemessen wird (Standard)
//             --bis 1300                          so viele CSS-Pixel der Seite von oben (Standard 1300)
//             --chrome <pfad>
// Ergebnis: <aus>.jpg (die Seite, JPEG 90) und <aus>.json (Maße, Lage des Knopfs und von Name/Preis in Bildpixeln, Adresse, Zeit).
//
// Regeln: nur die EIGENE Seite (maiosshop.com) – fremde Seiten lehnt das Skript ab. Cookie-Banner: „Nur notwendige“
// (datensparsam), das Newsletter-Fenster wird vor dem Foto entfernt. Nichts wird auf der Seite verändert außer dem
// Ausblenden dieser beiden Überlagerungen; Preis und Name sind, was die Seite gerade zeigt.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';

const arg = process.argv.slice(2);
const opt = (n, d) => { const i = arg.indexOf('--' + n); return i >= 0 ? arg[i + 1] : d; };
const URL_ = arg[0];
if (!URL_ || URL_.startsWith('--')) { console.error('Aufruf: node seitenfoto.mjs <https://maiosshop.com/...> --aus <pfad ohne Endung>'); process.exit(1); }
const host = new URL(URL_).hostname;
if (!['maiosshop.com', 'www.maiosshop.com', 'maios-shop.onrender.com', 'localhost', '127.0.0.1'].includes(host)) {
  console.error(`Nur die eigene Seite: ${host} ist nicht maiosshop.com`); process.exit(1);
}
const AUS = path.resolve(opt('aus', 'seitenfoto'));
const B = +opt('breite', 390), H = +opt('hoehe', 844), DPR = +opt('dpr', 3), BIS = +opt('bis', 1300);
const KNOPF = opt('knopf', 'In den Warenkorb');
const CHROME = opt('chrome', ['C:/Program Files/Google/Chrome/Application/chrome.exe',
  path.join(process.env.LOCALAPPDATA || '', 'Google/Chrome/Application/chrome.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p)));
if (!CHROME) { console.error('Kein Chrome/Edge gefunden, --chrome <pfad> angeben'); process.exit(1); }

const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'maios-foto-'));
const DBG = 9800 + Math.floor(Math.random() * 150);
const ch = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${DBG}`, `--user-data-dir=${profil}`, '--no-first-run',
  '--no-default-browser-check', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const ende = (code) => { try { ch.kill(); } catch {} setTimeout(() => { try { fs.rmSync(profil, { recursive: true, force: true }); } catch {} process.exit(code); }, 400); };
const warte = ms => new Promise(r => setTimeout(r, ms));

let ziel;
for (let i = 0; i < 60 && !ziel; i++) { await warte(250); try { ziel = (await (await fetch(`http://127.0.0.1:${DBG}/json/list`)).json()).find(t => t.type === 'page'); } catch {} }
if (!ziel) { console.error('Chrome antwortet nicht'); ende(1); await new Promise(() => {}); }
const ws = new WebSocket(ziel.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r, { once: true }));
let nr = 0; const wart = new Map();
ws.addEventListener('message', m => { const d = JSON.parse(m.data); if (d.id && wart.has(d.id)) { wart.get(d.id)(d); wart.delete(d.id); } });
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++nr; wart.set(id, d => d.error ? rej(new Error(method + ': ' + d.error.message)) : res(d.result)); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'JS-Fehler'); return r.result.value; };

try {
  await cdp('Emulation.setDeviceMetricsOverride', { width: B, height: H, deviceScaleFactor: DPR, mobile: true });
  await cdp('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  await cdp('Page.enable');
  await cdp('Page.navigate', { url: URL_ });
  // Render-Free-Plan kann ~50 s schlafen: bis 90 s auf eine fertige Seite warten
  let fertig = false;
  for (let i = 0; i < 360 && !fertig; i++) { await warte(250); fertig = await js('document.readyState==="complete" && !!document.body && document.body.innerText.length > 200').catch(() => false); }
  if (!fertig) throw new Error('Seite lädt nicht (schläft der Server?)');
  await warte(2500);
  // Cookie-Banner: datensparsame Wahl; Newsletter-Fenster weg
  await js(`(() => { const b = [...document.querySelectorAll('button,a')].find(e => /nur notwendige/i.test(e.textContent)); if (b) b.click(); return !!b; })()`);
  await warte(600);
  // schwebende Überlagerungen (Newsletter, Cookie-Knopf, Chat-Knopf, Leiste unten) stören auf einem Ganzseitenfoto:
  // alles mit position fixed/sticky, das nicht oben am Rand klebt, wird ausgeblendet. Kopfzeile oben bleibt.
  const weg = `(() => { let n = 0; document.querySelectorAll('body *').forEach(e => { const c = getComputedStyle(e);
    if ((c.position === 'fixed' || c.position === 'sticky') && e.getBoundingClientRect().top > 150) { e.style.setProperty('display', 'none', 'important'); n++; } }); return n; })()`;
  // Bilder fertig laden lassen (lazy): einmal durchscrollen
  await js(`(async () => { for (let y = 0; y < ${BIS}; y += 400) { scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } scrollTo(0, 0); await new Promise(r => setTimeout(r, 400)); })()`);
  await js(`Promise.all([...document.images].filter(i => !i.complete).map(i => new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 4000); })))`);
  await warte(500);
  const ausgeblendet = await js(weg);

  const mass = await js(`(() => {
    const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height }; };
    const sichtbar = e => { const b = e.getBoundingClientRect(); return b.width > 20 && b.height > 20 && getComputedStyle(e).visibility !== 'hidden'; };
    const knopf = [...document.querySelectorAll('button,a,[role=button]')].filter(sichtbar).find(e => e.textContent.replace(/\\s+/g, ' ').trim().toLowerCase().includes(${JSON.stringify(KNOPF.toLowerCase())}));
    const name = document.querySelector('h1');
    const preis = [...document.querySelectorAll('body *')].filter(e => e.children.length === 0 && sichtbar(e)).find(e => /^\\s*(€\\s*)?\\d+[.,]\\d\\d(\\s*€)?\\s*$/.test(e.textContent));
    return { knopf: r(knopf), knopfText: knopf ? knopf.textContent.replace(/\\s+/g, ' ').trim() : null,
      name: r(name), nameText: name ? name.textContent.trim() : null, preis: r(preis), preisText: preis ? preis.textContent.replace(/\\s+/g, ' ').trim() : null,
      hoehe: document.documentElement.scrollHeight };
  })()`);
  if (!mass.knopf) throw new Error(`Knopf „${KNOPF}“ nicht gefunden – Text mit --knopf angeben`);
  const hoch = Math.min(BIS, mass.hoehe);
  const bild = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 90, captureBeyondViewport: true, clip: { x: 0, y: 0, width: B, height: hoch, scale: 1 } });
  fs.mkdirSync(path.dirname(AUS), { recursive: true });
  fs.writeFileSync(AUS + '.jpg', Buffer.from(bild.data, 'base64'));
  const px = o => o && { x: Math.round(o.x * DPR), y: Math.round(o.y * DPR), w: Math.round(o.w * DPR), h: Math.round(o.h * DPR) };
  const info = { bild: path.basename(AUS) + '.jpg', adresse: URL_, zeit: new Date().toISOString(), breite: B * DPR, hoehe: hoch * DPR, dpr: DPR,
    ausgeblendet, knopf: px(mass.knopf), knopfText: mass.knopfText, name: px(mass.name), nameText: mass.nameText, preis: px(mass.preis), preisText: mass.preisText };
  fs.writeFileSync(AUS + '.json', JSON.stringify(info, null, 1));
  console.log(`✅ ${AUS}.jpg  ${info.breite}×${info.hoehe}  Knopf „${info.knopfText}“ bei y ${info.knopf.y}  Preis „${info.preisText}“  Name „${info.nameText}“`);
  ende(0);
} catch (e) { console.error('❌', e.message); ende(1); }
