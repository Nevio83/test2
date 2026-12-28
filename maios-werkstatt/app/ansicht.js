'use strict';

// Macht ein Bild einer Seite aus der Vorschau, damit ein Modell mit Augen sieht,
// was es geändert hat. Das passiert in einem unsichtbaren Fenster mit eigenem
// Speicher: Warenkorb und Cookie-Wahl in der sichtbaren Vorschau bleiben, wie sie sind.

const GERAET = { handy: { width: 390, height: 844, mobile: true }, rechner: { width: 1280, height: 800, mobile: false } };
const warte = (ms) => new Promise((r) => { setTimeout(r, ms); });

class Ansicht {
  constructor({ BrowserWindow }) { this.BrowserWindow = BrowserWindow; this.reihe = Promise.resolve(); }

  // Eins nach dem anderen, sonst kommen sich zwei Aufträge in die Quere.
  mache(a) { const p = this.reihe.then(() => this._mache(a)); this.reihe = p.catch(() => {}); return p; }

  async _mache({ adresse, seite = '/', geraet = 'rechner', wahl = null }) {
    const g = GERAET[geraet] || GERAET.rechner;
    let u; try { u = new URL(String(seite || '/').replace(/^(?!\/|https?:)/, '/'), adresse); } catch { return { fehler: 'this is not a page of the shop' }; }
    if (u.origin !== new URL(adresse).origin) return { fehler: 'only pages of the preview can be looked at' };
    u.searchParams.set('__bild', '1');
    const f = new this.BrowserWindow({ show: false, width: g.width, height: g.height, useContentSize: true, webPreferences: { offscreen: true, partition: 'ansicht', sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false, spellcheck: false } });
    const w = f.webContents, d = w.debugger; let status = 0;
    w.setAudioMuted(true); w.setWindowOpenHandler(() => ({ action: 'deny' })); w.session.setPermissionRequestHandler((_w, _p, r) => r(false));
    w.on('will-navigate', (e) => { if (new URL(e.url).origin !== u.origin) e.preventDefault(); });
    w.on('did-navigate', (_e, _u, s) => { status = s; });
    try {
      return await Promise.race([warte(25000).then(() => ({ fehler: 'the page did not finish loading' })), (async () => {
        // Ohne geladene Seite beantwortet das Fenster keinen einzigen Befehl.
        await w.loadURL('about:blank'); d.attach('1.3');
        await d.sendCommand('Emulation.setDeviceMetricsOverride', { width: g.width, height: g.height, deviceScaleFactor: 1, mobile: g.mobile });
        await d.sendCommand('Emulation.setTouchEmulationEnabled', { enabled: g.mobile });
        // Bewegung aus: sonst zeigt das Bild etwas halb Eingeblendetes.
        await d.sendCommand('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
        await w.loadURL(u.href).catch((e) => { if (!/ERR_ABORTED/.test(e.message)) throw e; });
        const m = await w.executeJavaScript(`(${messe})(${JSON.stringify(wahl || null)})`, true);
        await warte(250);
        const { data } = await d.sendCommand('Page.captureScreenshot', { format: 'jpeg', quality: 78 });
        const t = [status >= 400 ? `The page answered with HTTP ${status}.` : '', ...m].filter(Boolean).join(' ');
        return { bild: { mime: 'image/jpeg', daten: data }, text: t };
      })()]);
    } catch (e) { return { fehler: e.message }; } finally { if (!f.isDestroyed()) f.destroy(); }
  }
}

// Läuft in der Seite: wartet, bis alles da ist, rollt zur gesuchten Stelle und
// sagt in Worten, was man messen kann.
async function messe(wahl) {
  const warte = (ms) => new Promise((r) => { setTimeout(r, ms); }), ende = Date.now() + 6000, sagt = [];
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
  const zuBreit = document.documentElement.scrollWidth - innerWidth;
  if (zuBreit > 1) sagt.push(`The page is ${zuBreit} px wider than the screen.`);
  const f = window.__maiosFehler || []; if (f.length) sagt.push(`Errors on the page: ${f.slice(0, 4).map((x) => `${x.text}${x.datei ? ` (${x.datei}${x.zeile ? `:${x.zeile}` : ''})` : ''}`).join('; ')}.`);
  return sagt;
}

module.exports = { Ansicht };
