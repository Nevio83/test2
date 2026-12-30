'use strict';

// Macht ein Bild einer Seite aus der Vorschau, damit ein Modell mit Augen sieht,
// was es geändert hat, und misst nach, ob etwas nicht stimmt: ragt über den Rand,
// Fehler im Skript, leere Seite. Das passiert in einem unsichtbaren Fenster mit eigenem
// Speicher: Warenkorb und Cookie-Wahl in der sichtbaren Vorschau bleiben, wie sie sind.

const GERAET = { handy: { width: 390, height: 844, mobile: true }, rechner: { width: 1280, height: 800, mobile: false } };
const warte = (ms) => new Promise((r) => { setTimeout(r, ms); });

class Ansicht {
  constructor({ BrowserWindow }) { this.BrowserWindow = BrowserWindow; this.reihe = Promise.resolve(); }

  // Eins nach dem anderen, sonst kommen sich zwei Aufträge in die Quere.
  mache(a) { const p = this.reihe.then(() => this._mache(a)); this.reihe = p.catch(() => {}); return p; }

  // nurMessen: kein Bild, nur was nicht stimmt. kennung: hängt am Namen des Browsers, daran erkennt die Vorschau,
  // dass sie die Seite so ausliefern soll, wie sie vor der Änderung war.
  async _mache({ adresse, seite = '/', geraet = 'rechner', wahl = null, nurMessen = false, kennung = '' }) {
    const g = GERAET[geraet] || GERAET.rechner;
    let u; try { u = new URL(String(seite || '/').replace(/^(?!\/|https?:)/, '/'), adresse); } catch { return { fehler: 'this is not a page of the shop' }; }
    if (u.origin !== new URL(adresse).origin) return { fehler: 'only pages of the preview can be looked at' };
    u.searchParams.set('__bild', '1');
    const f = new this.BrowserWindow({ show: false, width: g.width, height: g.height, useContentSize: true, webPreferences: { offscreen: true, partition: 'ansicht', sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false, spellcheck: false, disableDialogs: true } });
    const w = f.webContents, d = w.debugger; let status = 0;
    w.setAudioMuted(true); w.setWindowOpenHandler(() => ({ action: 'deny' })); w.session.setPermissionRequestHandler((_w, _p, r) => r(false));
    w.on('will-navigate', (e) => { if (new URL(e.url).origin !== u.origin) e.preventDefault(); });
    w.on('did-navigate', (_e, _u, s) => { status = s; });
    try {
      return await Promise.race([warte(nurMessen ? 12000 : 25000).then(() => ({ fehler: 'the page did not finish loading' })), (async () => {
        // Ohne geladene Seite beantwortet das Fenster keinen einzigen Befehl.
        await w.loadURL('about:blank'); d.attach('1.3');
        await d.sendCommand('Emulation.setDeviceMetricsOverride', { width: g.width, height: g.height, deviceScaleFactor: 1, mobile: g.mobile });
        await d.sendCommand('Emulation.setTouchEmulationEnabled', { enabled: g.mobile });
        if (kennung) await d.sendCommand('Emulation.setUserAgentOverride', { userAgent: `${w.getUserAgent()} ${kennung}` });
        // Bewegung aus: sonst zeigt das Bild etwas halb Eingeblendetes.
        await d.sendCommand('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
        await w.loadURL(u.href).catch((e) => { if (!/ERR_ABORTED/.test(e.message)) throw e; });
        const m = await w.executeJavaScript(`(${messe})(${JSON.stringify(wahl || null)}, ${g.width}, ${probiere})`, true);
        if (status >= 400) m.maengel = [{ was: `status ${status}`, text: `The page answered with HTTP ${status}.`, kurz: status === 404 ? 'Seite fehlt' : `Fehler ${status}` }];
        if (nurMessen) return { maengel: m.maengel };
        await warte(250);
        const { data } = await d.sendCommand('Page.captureScreenshot', { format: 'jpeg', quality: 78 });
        return { bild: { mime: 'image/jpeg', daten: data }, text: [...m.sagt, ...m.maengel.map((x) => x.text)].join(' ') };
      })()]);
    } catch (e) { return { fehler: e.message }; } finally { if (!f.isDestroyed()) f.destroy(); }
  }
}

// Läuft in der Seite: wartet, bis alles da ist, rollt zur gesuchten Stelle und
// sagt in Worten, was man messen kann.
// → { sagt: [Sätze], maengel: [{ was, px, text, kurz }] }; an „was“ erkennt man denselben Mangel wieder
async function messe(wahl, breite, probiere) {
  const warte = (ms) => new Promise((r) => { setTimeout(r, ms); }), ende = Date.now() + 6000, sagt = [], maengel = [];
  let el = null;
  if (wahl) { try { while (!(el = document.querySelector(wahl)) && Date.now() < ende) await warte(150); } catch { sagt.push(`"${wahl}" is not a valid selector.`); } }
  if (el) el.scrollIntoView({ block: 'center', behavior: 'instant' }); else if (wahl) sagt.push(`Nothing on this page matches "${wahl}".`);
  await Promise.race([document.fonts.ready, warte(2500)]);
  const sichtbar = () => [...document.images].filter((b) => { const r = b.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight && !b.complete; });
  while (sichtbar().length && Date.now() < ende) await warte(120);
  await new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); });
  if (el) {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el), treffer = document.querySelectorAll(wahl).length;
    sagt.push(`"${wahl}" matches ${treffer} element${treffer === 1 ? '' : 's'}. The first is ${Math.round(r.width)}×${Math.round(r.height)} px at x=${Math.round(r.left)}, y=${Math.round(r.top)}: font ${s.fontSize}/${s.lineHeight} weight ${s.fontWeight}, color ${s.color}, background ${s.backgroundColor}, padding ${s.padding}, margin ${s.margin}, display ${s.display}.`);
    if (el.scrollWidth > el.clientWidth + 1 && s.overflow !== 'visible') sagt.push('Its content is wider than the element and gets cut off.');
  }

  const wer = (e) => { const k = (e.getAttribute('class') || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).join('.'); return e.tagName.toLowerCase() + (e.id ? `#${e.id}` : k ? `.${k}` : ''); };
  const sagtWas = (e) => (e.innerText || e.value || e.placeholder || e.alt || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  const mangel = (was, text, kurz, px) => { maengel.push({ was, text, kurz, ...(px ? { px } : {}) }); };
  const alle = [...document.body.querySelectorAll('*')].filter((e) => !e.hasAttribute('data-werkstatt')), da = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  // Auch ein Kasten ohne Text ist etwas, zum Beispiel ein Würfel aus farbigen Flächen.
  const malt = (e) => { const x = getComputedStyle(e); return /^(img|svg|canvas|video|iframe|input|button)$/i.test(e.tagName) || !/^(transparent|rgba\(.*, 0\))$/.test(x.backgroundColor) || x.backgroundImage !== 'none' || x.boxShadow !== 'none' || parseFloat(x.borderTopWidth) > 0; };
  if (!document.body.innerText.trim() && !alle.some((e) => da(e) && malt(e))) mangel('leer', 'The page is empty, nothing is visible.', 'nichts zu sehen');
  // Ein Handy zoomt eine zu breite Seite klein, innerWidth wächst dann mit. Darum zählt die Breite des Geräts.
  const de = document.documentElement, fest = [de, document.body].some((e) => /hidden|clip/.test(getComputedStyle(e).overflowX)), seite = de.clientWidth, zuBreit = fest ? 0 : Math.round(de.scrollWidth - seite);
  if (breite < 700 && seite > breite + 40) mangel('viewport', 'The page has no <meta name="viewport" content="width=device-width, initial-scale=1">, so a phone shows it tiny.', 'am Handy winzig');
  else {
    // Was in einem Kasten liegt, der rollt oder abschneidet, darf hinausragen. Was ganz draußen wartet, ist eine zugeklappte Schublade.
    const ragt = alle.map((e) => ({ e, r: e.getBoundingClientRect() })).filter(({ e, r }) => {
      if (r.width < 1 || r.height < 1 || r.right <= seite + 1 || (r.left >= seite && zuBreit <= 1) || getComputedStyle(e).visibility === 'hidden') return false;
      for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') return false;
      // Rollt die Seite nicht zur Seite, stört nur, was man lesen oder antippen will.
      return zuBreit > 1 || /^(a|button|input|select|textarea)$/i.test(e.tagName) || [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
    });
    const innen = ragt.filter(({ e }) => !ragt.some((x) => x.e !== e && e.contains(x.e))), weit = de.scrollWidth, gesagt = new Set();
    const hilft = (e, passt) => { const h = probiere(e, passt, wer); if (!h || gesagt.has(h)) return ''; gesagt.add(h); return ` ${h}`; };
    const drin = (ort) => de.scrollWidth <= weit && innen.every((x) => !ort.contains(x.e) || x.e.getBoundingClientRect().right <= seite + 1);
    for (const { e, r } of innen.slice(0, 3)) {
      const px = Math.round(r.right - seite), t = sagtWas(e), p = e.parentElement, schmuck = !t && /absolute|fixed/.test(getComputedStyle(e).position);
      mangel(`ragt ${wer(e)}`, `${wer(e)}${t ? ` "${t}"` : ''} sticks out ${px} px beyond the right edge of the screen${p && p !== document.body ? `, it is inside ${wer(p)} (display: ${getComputedStyle(p).display})` : ''}.${schmuck ? ' If it is only decoration, set "overflow-x: clip" on body.' : hilft(e, drin)}`, `${t ? `„${t}“` : wer(e)} ragt ${px} px über den Rand`, px);
    }
    if (zuBreit > 1 && !innen.length) {
      // Kein Kasten ragt hinaus, dann ist es sein Text: ein langes Wort, eine Zeile Code
      const lang = alle.filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === 'visible' && e.getBoundingClientRect().left + e.scrollWidth > seite + 1), e = lang.find((x) => !lang.some((y) => y !== x && x.contains(y)));
      mangel('breit', `The page is ${zuBreit} px wider than the screen${e ? `, because the text in ${wer(e)} does not break` : ''}.${e ? hilft(e, () => de.scrollWidth <= seite + 1) : ''}`, `${zuBreit} px zu breit`, zuBreit);
    }
  }
  for (const x of (window.__maiosFehler || []).slice(0, 4)) mangel(`${x.text} ${x.datei}`, `Error on the page: ${x.text}${x.datei ? ` (${x.datei}${x.zeile ? `:${x.zeile}` : ''})` : ''}.`, x.text.startsWith('Lädt nicht') ? x.text : 'Fehler im Skript');
  return { sagt, maengel };
}

// Läuft in der Seite: Was holt e zurück auf den Bildschirm? Ausprobiert, nicht geraten. Gemma schrieb sonst irgendetwas
// („width: 100%“), und der Knopf ragte weiter hinaus. passt(ort): Liegt jetzt alles drin, was in ort hinausragte?
function probiere(e, passt, wer) {
  const bis = Date.now() + 1500, eng = (x) => !/^(input|select|textarea|img|video|iframe|pre)$/i.test(x.tagName) && x.scrollWidth > x.clientWidth + 1;
  const hilft = (l, css, ort) => {
    const vorher = l.map((x) => [x, x.getAttribute('style'), eng(x)]);
    for (const x of l) for (const k of Object.keys(css)) x.style.setProperty(k, css[k], 'important');
    const gut = passt(ort) && vorher.every(([x, , schon]) => schon || !eng(x)); // nicht bloß zusammengequetscht
    for (const [x, stil] of vorher) { if (stil === null) x.removeAttribute('style'); else x.setAttribute('style', stil); }
    return gut;
  };
  // Wo trägt man es ein? Die letzte Regel, die x trifft, lieber eine nur für x als eine für mehreres.
  const regel = (x) => {
    const da = ['', '']; const geh = (l, datei) => { for (const z of l) { if (z.media && !matchMedia(z.media.mediaText).matches) continue; if (!z.selectorText) { if (z.cssRules) geh(z.cssRules, datei); } else if (z.selectorText !== '*' && x.matches(z.selectorText)) da[z.selectorText.includes(',') ? 1 : 0] = ` Its rule is "${z.selectorText}" in ${datei}.`; } };
    for (const s of document.styleSheets) { try { geh(s.cssRules, new URL(s.href || location.href).pathname.replace(/\/$/, '/index.html')); } catch { /* fremde Quelle */ } }
    return da[0] || da[1];
  };
  for (let k = e, p = e.parentElement, n = 0; p && k !== document.body && n < 6; k = p, p = p.parentElement, n++) {
    const art = getComputedStyle(p).display, kinder = [...p.children], schmal = { 'min-width': '0' }, breit = { 'max-width': '100%' }, rahmen = { 'box-sizing': 'border-box' }, wege = [];
    if (/flex|grid/.test(art)) wege.push(...kinder.slice(0, 8).map((x) => [[x], schmal, p]), [kinder, schmal, p, `every child of ${wer(p)}`]);
    if (k.tagName === 'PRE') wege.push([[k], { 'overflow-x': 'auto' }, k]);
    wege.push([[k], rahmen, k], [[k], breit, k], [[k], { ...breit, ...rahmen }, k], [[k], { width: 'auto' }, k]);
    if (/flex/.test(art)) wege.push([[p], { 'flex-wrap': 'wrap' }, p]);
    if (/grid/.test(art)) wege.push([[p], { 'grid-template-columns': '1fr' }, p, `${wer(p)} inside @media (max-width: 600px)`]);
    if (k === e) wege.push([[e], { 'overflow-wrap': 'anywhere' }, e], [[e], { 'white-space': 'normal' }, e]);
    for (const [l, css, ort, wo] of wege) {
      if (Date.now() > bis) return '';
      if (hilft(l, css, ort)) return `Tested on this page: "${Object.keys(css).map((x) => `${x}: ${css[x]}`).join('; ')}" on ${wo || wer(l[0])} fixes it.${wo ? '' : regel(l[0])}`;
    }
  }
  return '';
}

module.exports = { Ansicht };
