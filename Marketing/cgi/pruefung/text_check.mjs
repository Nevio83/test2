// Maios Text-Prüfung für Spot-Vorlagen (spot.html, voll.html, zerlegt.html, edel.html, katalog.html, vision.html …)
// Nach textcheck.mjs + readcheck.mjs aus MotionForge (github.com/aykutucesai/motionforge, MIT, © 2026 motionforge
// contributors), umgebaut auf die Maios-Schnittstelle (window.__frame/__dauer, wie render_spot.mjs) und die
// Maios-Sperrzonen. Ohne Zusatzpakete: Node ≥ 22 (eingebautes WebSocket) + installiertes Chrome.
//
//   node Marketing/cgi/pruefung/text_check.mjs <cfg.json> --seite Marketing/cgi/spot/edel.html
//   Optionen: --schritt 0.1        Abtastung in Sekunden
//             --erlaubt 3.2-3.6    Zeitbereiche, in denen Gedränge gewollt ist (Komma-getrennt)
//             --ohne pw,pp         Text-IDs (Teilstring), die nicht geprüft werden
//             --dump 0             nur die Textkästen zu einer Sekunde ausgeben (JSON)
//             --json bericht.json  Ergebnis zusätzlich als Datei
//             --chrome <pfad>
//
// Was gemessen wird (Text im DOM; Text in <canvas> nur, wenn die Vorlage ihn über window.__texte(t) meldet,
// als Liste {s, x0, y0, x1, y1, px}; Text in Bildern sieht die Prüfung nicht):
//   FEHLER  am Bildrand abgeschnitten            (mehr als 3 px außerhalb von 1080×1920)
//   FEHLER  überdeckt anderen Text               (Schnittfläche > 20 % des kleineren Kastens)
//   FEHLER  im eigenen Kasten abgeschnitten      (overflow:hidden und Inhalt größer)
//   FEHLER  in einer Sperrzone                   (oben bis y 192, unten ab y 1536, rechts ab x 930 – Maios-Regel)
//   FEHLER  Schrift kleiner als 28 px            (auf dem Handy nicht lesbar, MotionForge X2)
//   WARNUNG Schrift unter 40 px bei Fließtext    (MotionForge: Untertitel ≥ 48 px, Überschrift ≥ 64 px)
//   WARNUNG zu kurz zu lesen                     (sichtbar < 0,6 s + Zeichen/14; Maios-Einstellungen ≤ 2 s,
//                                                 darum nur Warnung – lange Namen kürzer fassen oder länger halten)
//   HINWEIS Text in Bild 0                       (MotionForge X7: der Hook muss in Bild 0 groß stehen)
// Exit: 0 keine Fehler, 1 Fehler gefunden, 2 Aufruf-/Seitenfehler.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

if (typeof WebSocket === 'undefined') { console.error('Node 22 oder neuer nötig (eingebautes WebSocket).'); process.exit(2); }
const HIER = path.dirname(fileURLToPath(import.meta.url));
const STAMM = path.resolve(HIER, '../../..');
const arg = process.argv.slice(2);
const opt = (n, d) => { const i = arg.indexOf('--' + n); return i >= 0 ? arg[i + 1] : d; };
const cfg = arg[0];
if (!cfg || cfg.startsWith('--')) { console.error('Aufruf: node text_check.mjs <cfg.json> --seite <vorlage.html>'); process.exit(2); }
const SCHRITT = +opt('schritt', 0.1);
const ERLAUBT = (opt('erlaubt', '') || '').split(',').filter(Boolean).map(r => r.split('-').map(Number));
const OHNE = (opt('ohne', '') || '').split(',').filter(Boolean);
const SPERRE = { oben: 192, unten: 1536, rechts: 930 };          // Maios-Sperrzonen bei 1080×1920
const CHROME = opt('chrome', ['C:/Program Files/Google/Chrome/Application/chrome.exe',
  path.join(process.env.LOCALAPPDATA || '', 'Google/Chrome/Application/chrome.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p)));
if (!CHROME) { console.error('Kein Chrome/Edge gefunden, --chrome <pfad> angeben'); process.exit(2); }

// --- Server + Chrome (wie render_spot.mjs) ---
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, s) => {
  const p = path.resolve(STAMM, '.' + decodeURIComponent(q.url.split('?')[0]));
  if (!p.startsWith(STAMM) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': TYP[path.extname(p).toLowerCase()] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(s);
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'maios-text-'));
const DBG = 9800 + Math.floor(Math.random() * 150);
const ch = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${DBG}`, `--user-data-dir=${profil}`, '--no-first-run',
  '--no-default-browser-check', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1080,1920', 'about:blank'], { stdio: 'ignore' });
const ende = (code) => { try { ch.kill(); } catch {} srv.close(); setTimeout(() => { try { fs.rmSync(profil, { recursive: true, force: true }); } catch {} process.exit(code); }, 400); };
let ziel;
for (let i = 0; i < 60 && !ziel; i++) { await new Promise(r => setTimeout(r, 250)); try { ziel = (await (await fetch(`http://127.0.0.1:${DBG}/json/list`)).json()).find(t => t.type === 'page'); } catch {} }
if (!ziel) { console.error('Chrome antwortet nicht'); ende(2); await new Promise(() => {}); }
const ws = new WebSocket(ziel.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r, { once: true }));
let nr = 0; const wart = new Map();
ws.addEventListener('message', m => { const d = JSON.parse(m.data); if (d.id && wart.has(d.id)) { wart.get(d.id)(d); wart.delete(d.id); } });
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++nr; wart.set(id, d => d.error ? rej(new Error(method + ': ' + d.error.message)) : res(d.result)); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'JS-Fehler'); return r.result.value; };

// Textkästen im Browser einsammeln: Text je nächstem Block-Element gruppiert, unsichtbarer Text (Deckkraft < 0,05,
// visibility hidden) übersprungen, Kästen auf das beschnitten, was overflow-Eltern zeigen (aus MotionForge collectTexts).
const SAMMELN = `(() => {
  const deck = el => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= Number(cs.opacity); if (o < 0.05) return 0; } return o; };
  const block = el => { for (let e = el; e && e !== document.body; e = e.parentElement) if (!getComputedStyle(e).display.startsWith('inline')) return e; return document.body; };
  const pfad = el => { if (el.id) return '#' + el.id; const t = []; for (let e = el; e && e !== document.body; e = e.parentElement) {
    if (e.id) { t.unshift('#' + e.id); break; } t.unshift(e.tagName.toLowerCase() + '.' + (e.className || '').toString().split(' ')[0]); } return t.join('>'); };
  const clip = el => { let b = { x0: -1e9, y0: -1e9, x1: 1e9, y1: 1e9 }; for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
    const cs = getComputedStyle(e); if (/(hidden|clip)/.test(cs.overflowX + cs.overflowY)) { const r = e.getBoundingClientRect();
    b = { x0: Math.max(b.x0, r.left), y0: Math.max(b.y0, r.top), x1: Math.min(b.x1, r.right), y1: Math.min(b.y1, r.bottom) }; } } return b; };
  const g = new Map(); const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const text = n.textContent.replace(/\\s+/g, ' ').trim(); if (!text) continue;
    const p = n.parentElement; if (!p || ['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE'].includes(p.tagName)) continue;
    const a = deck(p); if (a === 0) continue;
    const r0 = document.createRange(); r0.selectNodeContents(n); const c = clip(p);
    const rs = [...r0.getClientRects()].map(r => ({ l: Math.max(r.left, c.x0), t: Math.max(r.top, c.y0), r: Math.min(r.right, c.x1), b: Math.min(r.bottom, c.y1) })).filter(r => r.r - r.l > 1 && r.b - r.t > 1);
    if (!rs.length) continue;
    const bl = block(p); const fs = parseFloat(getComputedStyle(p).fontSize);
    // tatsächliche Größe auf dem Bildschirm: Schriftgröße × Skalierung aller transformierten Eltern
    const rr = p.getBoundingClientRect(); const sk = p.offsetWidth > 0 && p.offsetHeight > 0 ? Math.sqrt((rr.width * rr.height) / (p.offsetWidth * p.offsetHeight)) : 1;   // Skalierung durch Transformationen (Flächenverhältnis, unempfindlich gegen Drehung um 90°)
    const x = g.get(bl) || { id: pfad(bl), teile: [], x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9, px: 1e9, deck: 0 };
    x.teile.push(text); x.px = Math.min(x.px, fs * (isFinite(sk) && sk > 0.2 ? Math.min(sk, 4) : 1)); x.deck = Math.max(x.deck, a);
    for (const r of rs) { x.x0 = Math.min(x.x0, r.l); x.y0 = Math.min(x.y0, r.t); x.x1 = Math.max(x.x1, r.r); x.y1 = Math.max(x.y1, r.b); }
    g.set(bl, x);
  }
  const zu = [];
  for (const el of document.body.querySelectorAll('*')) { const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) continue;
    if (!/(hidden|clip)/.test(cs.overflow + cs.overflowX + cs.overflowY)) continue;
    if (![...el.childNodes].some(k => k.nodeType === 3 && k.textContent.trim())) continue;
    if (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2) zu.push(el.textContent.replace(/\\s+/g, ' ').trim()); }
  return { kaesten: [...g.values()].map(x => ({ id: x.id, text: x.teile.join(' '), x0: x.x0, y0: x.y0, x1: x.x1, y1: x.y1, px: Math.round(x.px), deck: x.deck })), zu };
})()`;

// Text, den eine Vorlage in ein <canvas> malt (anleitung.html, roentgen.html, pixelspiel.html)
const GEMALT = (t) => `(window.__texte ? window.__texte(${t}) : []).map(q => ({ id: 'canvas', text: q.s, x0: q.x0, y0: q.y0, x1: q.x1, y1: q.y1, px: Math.round(q.px || q.y1 - q.y0), deck: 1 }))`;
const sammle = async (t) => { const r = await js(SAMMELN); return { ...r, kaesten: [...r.kaesten, ...await js(GEMALT(t))] }; };

try {
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });
  const rel = path.relative(STAMM, path.resolve(cfg)).split(path.sep).join('/');
  const vorlage = path.relative(STAMM, path.resolve(STAMM, opt('seite', 'Marketing/cgi/spot/spot.html'))).split(path.sep).join('/');
  await cdp('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/${vorlage}?cfg=${encodeURIComponent('/' + rel)}` });
  let ok = false;
  for (let i = 0; i < 240 && !ok; i++) { await new Promise(r => setTimeout(r, 250)); ok = await js('window.__ready===true').catch(() => false);
    const f = await js('window.__fehler||null').catch(() => null); if (f) throw new Error(f); }
  if (!ok) throw new Error('Seite wird nicht fertig');
  const dauer = await js('window.__dauer');

  if (opt('dump') !== undefined) {
    await js(`window.__frame(${+opt('dump')})`);
    const { kaesten } = await sammle(+opt('dump'));
    console.log(JSON.stringify(kaesten.map(b => ({ ...b, x0: Math.round(b.x0), y0: Math.round(b.y0), x1: Math.round(b.x1), y1: Math.round(b.y1) })), null, 1));
    ende(0); await new Promise(() => {});
  }

  const funde = new Map();
  const erlaubt = t => ERLAUBT.some(([a, b]) => t >= a - 1e-6 && t <= b + 1e-6);
  const merke = (stufe, art, text, t) => { const k = art + '|' + text; const f = funde.get(k);
    if (f) { f.t1 = t; f.n++; } else funde.set(k, { stufe, art, text, t0: t, t1: t, n: 1, erlaubt: erlaubt(t) }); };
  const kurz = s => s.length > 40 ? s.slice(0, 39) + '…' : s;
  const flaeche = b => Math.max(0, b.x1 - b.x0) * Math.max(0, b.y1 - b.y0);
  const stuecke = new Map();   // für die Lesezeit: gleiche ID + gleicher Text = ein Stück
  let bild0 = [];

  for (let t = 0; t <= dauer + 1e-9; t += SCHRITT) {
    const tt = Math.round(t * 1000) / 1000;
    await js(`window.__frame(${tt})`);
    const { kaesten, zu } = await sammle(tt);
    const B = kaesten.filter(b => b.x1 - b.x0 > 2 && b.y1 - b.y0 > 2 && !OHNE.some(o => b.id.includes(o)));
    if (tt === 0) bild0 = B.filter(b => b.deck > 0.5);
    const gesehen = new Set();
    for (const b of B) {
      const L = kurz(b.text), voll = b.deck > 0.5;
      if (b.text.length > 1 && (b.x0 < -3 || b.y0 < -3 || b.x1 > 1083 || b.y1 > 1923)) merke('FEHLER', 'am Bildrand abgeschnitten', L, tt);
      else if (voll && (b.y0 < SPERRE.oben || b.y1 > SPERRE.unten || b.x1 > SPERRE.rechts)) merke('FEHLER', `in einer Sperrzone (x ${Math.round(b.x0)}–${Math.round(b.x1)}, y ${Math.round(b.y0)}–${Math.round(b.y1)})`, L, tt);
      if (voll && b.px < 28) merke('FEHLER', `Schrift ${b.px} px (< 28)`, L, tt);
      else if (voll && b.px < 40 && b.text.length > 24) merke('WARNUNG', `Schrift ${b.px} px bei längerem Text (< 40)`, L, tt);
      // Lesezeit: erste zusammenhängende, voll sichtbare Strecke
      const k = b.id + '\u0000' + b.text;
      const s = stuecke.get(k) || { id: b.id, text: b.text, start: null, lauf: 0, zu: false };
      stuecke.set(k, s);
      if (voll && b.x0 >= -1 && b.y0 >= -1 && b.x1 <= 1081 && b.y1 <= 1921 && !s.zu) {
        if (s.start === null) s.start = tt;
        s.lauf = Math.min(tt + SCHRITT, dauer) - s.start; gesehen.add(k);
      }
    }
    for (const [k, s] of stuecke) if (s.start !== null && !gesehen.has(k)) s.zu = true;
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i], b = B[j]; if (a.text === b.text || a.deck < 0.5 || b.deck < 0.5) continue;
      const s = { x0: Math.max(a.x0, b.x0), y0: Math.max(a.y0, b.y0), x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1) };
      if (s.x1 > s.x0 && s.y1 > s.y0 && flaeche(s) > 0.2 * Math.min(flaeche(a), flaeche(b))) merke('FEHLER', 'überdeckt anderen Text', `"${kurz(a.text)}" × "${kurz(b.text)}"`, tt);
    }
    for (const z of zu) merke('FEHLER', 'im eigenen Kasten abgeschnitten', kurz(z), tt);
  }
  for (const s of stuecke.values()) {
    if (s.start === null || OHNE.some(o => s.id.includes(o))) continue;
    if (s.id === 'canvas' && [...stuecke.values()].some(o => o !== s && o.text.startsWith(s.text))) continue;   // Schreibmaschine: Anfang eines längeren Textes
    const zeichen = s.text.replace(/\s/g, '').length, noetig = Math.max(1.2, 0.6 + zeichen / 14);
    if (s.lauf + 1e-6 < noetig && s.lauf < dauer - 0.05) merke('WARNUNG', `zu kurz zu lesen (${s.lauf.toFixed(2)} s, braucht ${noetig.toFixed(2)} s)`, kurz(s.text), s.start);
  }

  // Überdeckung nur in einer einzigen Abtastung = mitten in einer Ein-/Ausblendung -> Warnung statt Fehler
  for (const f of funde.values()) if (f.art === 'überdeckt anderen Text' && f.n === 1) { f.stufe = 'WARNUNG'; f.art += ' (nur 1 Abtastung, Übergang?)'; }
  const liste = [...funde.values()].sort((a, b) => a.t0 - b.t0);
  const fehler = liste.filter(f => f.stufe === 'FEHLER' && !f.erlaubt), warn = liste.filter(f => f.stufe === 'WARNUNG' && !f.erlaubt);
  console.log(`text_check: ${rel} mit ${vorlage}, ${dauer.toFixed(2)} s, alle ${SCHRITT} s`);
  console.log(`  HINWEIS Bild 0 zeigt: ${bild0.map(b => `"${kurz(b.text)}" (${b.px} px)`).join(', ') || 'keinen Text'}`);
  if (!bild0.some(b => b.px >= 60)) console.log('  WARNUNG Bild 0 hat keinen großen Hook-Text (≥ 60 px) – MotionForge X7 / Maios „Hook in 0–1 s“');
  for (const f of [...fehler, ...warn]) console.log(`  ${f.stufe.padEnd(7)} ${f.art}: ${f.text}  bei ${f.t1 > f.t0 ? `${f.t0.toFixed(2)}–${f.t1.toFixed(2)}` : f.t0.toFixed(2)} s`);
  const imRahmen = liste.filter(f => f.erlaubt).length; if (imRahmen) console.log(`  OK      ${imRahmen} Fund(e) in --erlaubt-Bereichen`);
  console.log(`Ergebnis: ${fehler.length ? 'FEHLER' : 'OK'} (${fehler.length} Fehler, ${warn.length} Warnungen)`);
  if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify({ vorlage, cfg: rel, dauer, bild0, funde: liste }, null, 1));
  ende(fehler.length ? 1 : 0);
} catch (e) { console.error('FEHLER', e.message); ende(2); }
