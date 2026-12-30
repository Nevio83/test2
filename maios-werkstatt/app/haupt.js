'use strict';

// Hauptprozess der App: das Fenster, die eigene Adresse werkstatt://, Befehle,
// die nur ein Programm auf dem Rechner ausführen kann, und der Anschluss für
// VS Code und andere Programme. Gedacht, gelesen und geändert wird im Kern.
//
//   --hintergrund  ohne Fenster starten (so ruft die VS-Code-Erweiterung)
//   --beenden      die laufende App schließen (so ruft das Setup, bevor es neue Dateien hinlegt)
//   WERKSTATT_ORDNER  anderer Datenordner · WERKSTATT_TEST=1  für Prüfläufe

const { app, BrowserWindow, Menu, clipboard, dialog, ipcMain, nativeTheme, net, powerSaveBlocker, protocol, safeStorage, screen, session, shell } = require('electron');
const crypto = require('crypto');
const fs = require('fs');
const pfad = require('path');
const { Werkstatt } = require('../kern/werkstatt');
const { Lokal } = require('../kern/lokal');
const { Schnittstelle, neuerSchluessel, PORT } = require('../kern/schnittstelle');
const { NAME, datenOrdner } = require('../kern/fern');
const { lese, schreibe } = require('../kern/ablage');
const { istGeheim } = require('../kern/schutz');
const { PROJEKTE } = require('../kern/ort');
const { Tresor } = require('./tresor');
const { Ansicht } = require('./ansicht');
const { projektOrte } = require('./orte');
const vscode = require('./vscode');

const TEST = process.env.WERKSTATT_TEST === '1', HINTERGRUND = process.argv.includes('--hintergrund'), BEENDEN = process.argv.includes('--beenden');
const WURZEL = pfad.join(__dirname, '..'), OBERFLAECHE = pfad.join(WURZEL, 'oberflaeche', 'fertig');
// Im fertigen Programm liegen Laufzeit und Erweiterung neben dem Programmcode.
const BEILAGE = app.isPackaged ? process.resourcesPath : pfad.join(WURZEL, 'bau', 'beilage');
const FARBEN = { hell: ['#F3F1EA', '#17191C'], dunkel: ['#17191C', '#F3F1EA'] };
const KOPF = 44; // Höhe der Titelleiste ohne ihre Linie, siehe stil.css
const RUHE = 15 * 60000; // so lange bleibt die App ohne Fenster für VS Code da
const TYPEN = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif', '.svg': 'image/svg+xml' };
const BILD = /\.(png|jpe?g|webp|gif|avif|svg)$/i;

const DATEN = datenOrdner();
app.setName(NAME);
app.setPath('userData', DATEN);
app.setPath('sessionData', pfad.join(DATEN, 'fenster'));
app.setAppUserModelId('de.maios.werkstatt');
app.commandLine.appendSwitch('disable-component-update'); // die App lädt nichts von selbst nach
// Nach außen ein gewöhnlicher Browser, ohne den Namen der App.
app.userAgentFallback = app.userAgentFallback.replace(/\S+ (?=Chrome\/)/, '').replace(/ Electron\/\S+/, '');
protocol.registerSchemesAsPrivileged([{ scheme: 'werkstatt', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

let fenster = null, werkstatt = null, schnittstelle = null, verbindung = null, ansicht = null, wunsch = null, endet = false, nochmal = null, mitFenster = !HINTERGRUND, bereit = false;

// ── Protokoll für den Fall, dass etwas klemmt ────────────────────────────
function notiere(was, e) {
  try {
    const d = pfad.join(DATEN, 'protokoll.txt'); fs.mkdirSync(DATEN, { recursive: true });
    if (fs.existsSync(d) && fs.statSync(d).size > 400000) fs.renameSync(d, pfad.join(DATEN, 'protokoll-alt.txt'));
    fs.appendFileSync(d, `${new Date().toISOString()} ${was}: ${(e && e.stack) || e}\n`);
  } catch { /* dann eben nicht */ }
  if (TEST) console.error(was, e);
}
process.on('uncaughtException', (e) => notiere('Fehler', e));
process.on('unhandledRejection', (e) => notiere('Nicht abgefangen', e));

// ── werkstatt://app/… Oberfläche, werkstatt://projekt/… Produktfotos ─────
function richtlinie(einmal) {
  return `default-src 'none'; script-src 'self'; style-src 'self' 'nonce-${einmal}'; font-src 'self'; img-src 'self' werkstatt://projekt data: blob:; frame-src http://127.0.0.1:*; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`;
}
async function liefere(anfrage) {
  const fehlt = (s = 404) => new Response(null, { status: s, headers: { 'content-security-policy': richtlinie('x') } });
  let u, weg; try { u = new URL(anfrage.url); weg = decodeURIComponent(u.pathname).replace(/^\/+/, ''); } catch { return fehlt(400); }
  if (weg.includes('..') || weg.includes('\\') || weg.includes('\0')) return fehlt(400);
  let datei;
  if (u.host === 'app') datei = pfad.join(OBERFLAECHE, weg || 'index.html');
  else if (u.host === 'projekt' && werkstatt && werkstatt.projekt && BILD.test(weg)) { try { const a = werkstatt.projekt.aufloesen(weg); if (istGeheim(a.rel)) return fehlt(); datei = a.voll; } catch { return fehlt(); } } else return fehlt();
  let inhalt; try { inhalt = await fs.promises.readFile(datei); } catch { return fehlt(); }
  const einmal = crypto.randomBytes(16).toString('base64'), art = pfad.extname(datei).toLowerCase();
  if (art === '.html') inhalt = inhalt.toString('utf8').replace('__NONCE__', einmal);
  return new Response(inhalt, { headers: { 'content-type': TYPEN[art] || 'application/octet-stream', 'content-security-policy': richtlinie(einmal), 'x-content-type-options': 'nosniff', 'cache-control': u.host === 'projekt' ? 'max-age=300' : 'no-cache' } });
}

// ── Befehle ──────────────────────────────────────────────────────────────
const paket = () => ({ version: app.getVersion(), paket: pfad.join(BEILAGE, 'maios-werkstatt.vsix') });
async function oeffnePfad(p) { const f = await shell.openPath(p); if (f) throw new Error(f); }

// Was der Kern nicht kann, weil es ein Fenster oder Windows braucht
const GAST = {
  async stand() {
    const s = await werkstatt.rufe('stand');
    if (wunsch) { const z = wunsch; wunsch = null; setTimeout(() => sende({ art: 'zeige', ziel: z }), 60); }
    return { ...s, schnittstelle: { adresse: `http://127.0.0.1:${schnittstelle.port}/v1` }, vscode: vscode.stand(paket()) };
  },
  async waehleOrdner() {
    const w = await dialog.showOpenDialog(fenster, { title: 'Projektordner wählen', defaultPath: werkstatt.projekt ? werkstatt.projekt.ordner : fs.existsSync(PROJEKTE) ? PROJEKTE : app.getPath('home'), buttonLabel: 'Diesen Ordner nehmen', properties: ['openDirectory'] });
    return w.canceled ? null : werkstatt.rufe('projekt', { ordner: w.filePaths[0] });
  },
  kopiere({ text }) { clipboard.writeText(String(text)); return true; },
  kopiereSchnittstelle() { clipboard.writeText(verbindung.schluessel); return true; },
  vscodeStand: () => vscode.stand(paket()),
  vscodeEinbauen: () => vscode.einbauen(paket()),
  oeffneDaten: () => oeffnePfad(DATEN),
  lizenzen: () => oeffnePfad(pfad.join(OBERFLAECHE, 'LIZENZEN.txt'))
};
const rufe = (name, args) => (Object.hasOwn(GAST, name) ? GAST[name](args || {}) : werkstatt.rufe(name, args));

// Was VS Code über die laufende App tun darf: Modelle und Schlüssel verwalten,
// damit Nevio das nur einmal einrichtet. Dateien und Befehle gehören nicht dazu.
const FERN = {
  da: () => ({ version: app.getVersion() }),
  ...Object.fromEntries(['modelle', 'schluessel', 'schluesselWeg', 'freeKeyUebernehmen', 'lokalLade', 'lokalHalt', 'lokalWeg', 'lokalEnde'].map((n) => [n, (a) => werkstatt.rufe(n, a)])),
  einstellung: ({ name, wert }) => { if (!['aus', 'reihenfolge', 'lokalAn'].includes(name)) throw new Error('Das stellt jedes Programm für sich ein.'); return werkstatt.rufe('einstellung', { name, wert }); },
  waerme: ({ inhalt, bedarf }) => { werkstatt.wechsler.waerme(inhalt, bedarf); },
  vergiss: ({ gespraech }) => werkstatt.wechsler.vergiss(String(gespraech)),
  // Bild einer Seite, die auf diesem Rechner läuft (Vorschau in VS Code)
  ansicht: (a) => { if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(a.adresse)) throw new Error('Nur Seiten auf diesem Rechner.'); return ansicht.mache(a); },
  zeige: (ziel) => { oeffneFenster(ziel && Object.keys(ziel).length ? ziel : null); }
};

function sende(e) { if (fenster && !fenster.isDestroyed()) fenster.webContents.send('ereignis', e); }
const arbeitet = () => Boolean(werkstatt && [...werkstatt.offen.values()].some((a) => a.laeuft));

let wach = null;
function vomKern(e) {
  sende(e);
  if (e.art === 'einstellung' && e.name === 'farben') faerbe();
  // Solange etwas läuft, geht der Rechner nicht schlafen.
  const an = arbeitet() || Boolean(werkstatt.lokal && werkstatt.lokal.laedt);
  if (an && wach === null) wach = powerSaveBlocker.start('prevent-app-suspension'); else if (!an && wach !== null) { powerSaveBlocker.stop(wach); wach = null; }
  // Fertig oder eine Frage, und das Fenster liegt hinten: in der Taskleiste blinken.
  if (fenster && !fenster.isDestroyed() && !fenster.isFocused() && e.auftrag && (e.art === 'ende' || e.art === 'frage')) fenster.flashFrame(true);
}

// ── Fenster ──────────────────────────────────────────────────────────────
const merkzettel = pfad.join(DATEN, 'fenster.json');
const farben = () => FARBEN[nativeTheme.shouldUseDarkColors ? 'dunkel' : 'hell'];
function faerbe() {
  const f = werkstatt.e.farben; nativeTheme.themeSource = f === 'dunkel' ? 'dark' : f === 'windows' ? 'system' : 'light';
  if (!fenster || fenster.isDestroyed()) return;
  const [grund, zeichen] = farben(); fenster.setBackgroundColor(grund); fenster.setTitleBarOverlay({ color: grund, symbolColor: zeichen, height: KOPF });
}

function oeffneFenster(ziel = null) {
  if (fenster) { if (fenster.isMinimized()) fenster.restore(); fenster.show(); fenster.focus(); if (ziel) sende({ art: 'zeige', ziel }); return; }
  wunsch = ziel;
  const alt = lese(merkzettel, {}), platz = screen.getPrimaryDisplay().workAreaSize;
  // Der Bildschirm vom letzten Mal kann inzwischen abgesteckt sein.
  const da = alt.width && screen.getAllDisplays().some(({ workArea: a }) => alt.x < a.x + a.width - 120 && alt.x + alt.width > a.x + 120 && alt.y > a.y - 20 && alt.y < a.y + a.height - 120);
  const g = da ? { x: alt.x, y: alt.y, width: alt.width, height: alt.height } : { width: Math.min(1360, platz.width), height: Math.min(880, platz.height) };
  // Auf kleinen Laptops gleich den ganzen Bildschirm nehmen
  const gross = da ? alt.gross : platz.width < 1600 || platz.height < 940, [grund, zeichen] = farben();
  const f = fenster = new BrowserWindow({
    ...g, minWidth: 720, minHeight: 480, show: false, title: NAME, backgroundColor: grund, titleBarStyle: 'hidden', titleBarOverlay: { color: grund, symbolColor: zeichen, height: KOPF },
    ...(process.platform === 'win32' ? {} : { icon: pfad.join(WURZEL, 'app', 'symbol', '256.png') }), // unter Windows gilt das Symbol der Exe
    webPreferences: { preload: pfad.join(__dirname, 'vorspann.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false, webviewTag: false }
  });
  const w = f.webContents;
  if (gross) f.maximize();
  f.once('ready-to-show', () => { w.setZoomLevel(alt.zoom || 0); f.show(); });
  f.on('focus', () => f.flashFrame(false));
  f.on('close', (e) => {
    if (arbeitet() && !TEST && !endet) {
      const a = dialog.showMessageBoxSync(f, { type: 'question', title: NAME, message: 'Es läuft noch ein Auftrag.', detail: 'Wenn du jetzt schließt, hört er auf. Was schon geändert ist, bleibt und lässt sich später zurücknehmen.', buttons: ['Weiterarbeiten lassen', 'Schließen'], defaultId: 0, cancelId: 0, noLink: true });
      if (a === 0) { e.preventDefault(); return; }
    }
    schreibe(merkzettel, { ...f.getNormalBounds(), gross: f.isMaximized(), zoom: w.getZoomLevel() });
  });
  f.on('closed', () => {
    fenster = null; for (const a of werkstatt.offen.values()) a.stopp();
    werkstatt.rufe('vorschauEnde').catch(() => {});
    // Hat VS Code die App eben noch gebraucht, bleibt sie ohne Fenster da.
    if (!schnittstelle.gebraucht(RUHE)) app.quit();
  });

  // Nichts verlässt das Fenster: Seiten der Vorschau bleiben im Rahmen, alles andere öffnet der Browser.
  const draussen = (adresse) => { if (/^https:\/\//.test(adresse) || istVorschau(adresse)) shell.openExternal(adresse); };
  w.setWindowOpenHandler(({ url }) => { draussen(url); return { action: 'deny' }; });
  w.on('will-navigate', (e) => e.preventDefault());
  w.on('will-frame-navigate', (e) => { if (e.isMainFrame) { e.preventDefault(); return; } if (!istVorschau(e.url) && e.url !== 'about:blank') { e.preventDefault(); draussen(e.url); } });
  w.on('render-process-gone', (_e, d) => { notiere('Oberfläche', d.reason); if (d.reason !== 'clean-exit' && !f.isDestroyed()) w.reload(); });
  w.on('context-menu', (_e, p) => {
    const l = p.isEditable ? [{ role: 'undo', label: 'Rückgängig', enabled: p.editFlags.canUndo }, { type: 'separator' }, { role: 'cut', label: 'Ausschneiden', enabled: p.editFlags.canCut }, { role: 'copy', label: 'Kopieren', enabled: p.editFlags.canCopy }, { role: 'paste', label: 'Einfügen', enabled: p.editFlags.canPaste }, { role: 'selectAll', label: 'Alles markieren' }]
      : p.selectionText.trim() ? [{ role: 'copy', label: 'Kopieren' }] : [];
    if (l.length) Menu.buildFromTemplate(l).popup({ window: f });
  });
  w.on('before-input-event', (e, t) => {
    if (t.type !== 'keyDown') return;
    if (t.control && !t.alt && ['+', '=', '-', '0'].includes(t.key)) { e.preventDefault(); w.setZoomLevel(t.key === '0' ? 0 : Math.max(-2, Math.min(4, w.getZoomLevel() + (t.key === '-' ? -0.5 : 0.5)))); }
    if (!app.isPackaged && t.key === 'F12') w.toggleDevTools();
  });
  w.loadURL('werkstatt://app/');
}
const istVorschau = (adresse) => { const v = werkstatt.vorschau && werkstatt.vorschau.stand(); try { return Boolean(v && v.adresse) && new URL(adresse).origin === v.adresse; } catch { return false; } };

// ── Start und Ende ───────────────────────────────────────────────────────
async function starte() {
  Menu.setApplicationMenu(null);
  protocol.handle('werkstatt', liefere);
  session.defaultSession.setPermissionRequestHandler((_w, _p, r) => r(false));
  session.defaultSession.setPermissionCheckHandler(() => false);
  session.defaultSession.on('will-download', (e) => e.preventDefault());
  // Über Windows statt über Node ins Netz: So gelten Proxy und Zertifikate des
  // Rechners, auch wenn ein Virenschutz die Verbindung prüft.
  const holer = (adresse, o = {}) => (/^http:\/\/(127\.0\.0\.1|localhost)(:|\/)/.test(adresse) ? fetch(adresse, o) : net.fetch(adresse, { ...o, credentials: 'omit' }));
  const lokal = new Lokal({ programm: process.env.WERKSTATT_LAUFZEIT || pfad.join(BEILAGE, 'laufzeit'), daten: pfad.join(DATEN, 'modelle'), fremdOrdner: app.getPath('appData'), holer });
  ansicht = new Ansicht({ BrowserWindow });
  werkstatt = new Werkstatt({ daten: DATEN, tresor: new Tresor(pfad.join(DATEN, 'schluessel.json'), safeStorage), lokal, holer, ansicht: (a) => ansicht.mache(a), oeffne: (a) => shell.openExternal(a), version: app.getVersion(), projektVorschlaege: () => (TEST && process.env.WERKSTATT_PROJEKT ? [process.env.WERKSTATT_PROJEKT] : projektOrte({ extra: [app.getPath('documents'), app.getPath('desktop')] })) });
  werkstatt.on('ereignis', vomKern);
  faerbe(); nativeTheme.on('updated', () => { if (werkstatt.e.farben === 'windows') faerbe(); });

  ipcMain.handle('rufe', async (e, name, args) => {
    // Nur unsere eigene Seite, nie der Shop in der Vorschau
    if (!fenster || e.senderFrame !== fenster.webContents.mainFrame || !e.senderFrame.url.startsWith('werkstatt://app/')) return { ok: false, fehler: 'Nicht erlaubt.' };
    try { const wert = await rufe(name, args); return { ok: true, wert: wert === undefined ? null : wert }; } catch (f) { if (!f.art) notiere(name, f); return { ok: false, fehler: f.message, art: f.art || null }; }
  });

  const alt = lese(pfad.join(DATEN, 'verbindung.json'), {});
  verbindung = { schluessel: alt.schluessel || neuerSchluessel(), programm: process.execPath, zusatz: app.isPackaged ? [] : [WURZEL], fassung: app.getVersion() };
  schnittstelle = new Schnittstelle({ wechsler: werkstatt.wechsler, schluessel: () => verbindung.schluessel, rufe: FERN, version: app.getVersion(), andere: () => werkstatt.e.schnittstelle });
  verbindung.port = await schnittstelle.starte(Number(process.env.WERKSTATT_PORT) || PORT);
  schreibe(pfad.join(DATEN, 'verbindung.json'), verbindung);

  bereit = true; if (mitFenster) oeffneFenster();
  // Wer die Erweiterung in VS Code hat, bekommt sie nach einem Update der App in derselben Fassung.
  setTimeout(() => { const v = vscode.stand(paket()); if (app.isPackaged && v.eingebaut && v.neu && v.eingebaut !== v.neu) vscode.einbauen(paket()).catch((e) => notiere('VS Code', e)); }, 8000).unref();
  setInterval(() => { if (!fenster && !arbeitet() && !schnittstelle.gebraucht(RUHE)) app.quit(); }, 60000).unref();
}

if (!app.requestSingleInstanceLock({ hintergrund: HINTERGRUND, beenden: BEENDEN }) || BEENDEN) app.exit(0);
else {
  app.on('second-instance', (_e, _argv, _ort, mehr = {}) => {
    // Zugemacht und gleich wieder aufgemacht, während sie noch ablegt, was das Modell gelesen
    // hat: Danach geht sie von selbst wieder auf. Nur nicht, wenn das Setup ihre Dateien tauscht.
    if (endet) { if (mehr.beenden) nochmal = 'nein'; else if (!nochmal || nochmal === 'hintergrund') nochmal = mehr.hintergrund ? 'hintergrund' : 'fenster'; return; }
    if (mehr.hintergrund) return;
    // Mitten in einem Auftrag schließt sie auch das Setup nicht, dann sieht man das Fenster.
    if (mehr.beenden && !arbeitet()) { nochmal = 'nein'; app.quit(); return; }
    mitFenster = true; if (bereit) oeffneFenster(); // zweiter Doppelklick
  });
  app.on('window-all-closed', () => { /* entscheidet „closed“ weiter oben */ });
  app.on('before-quit', (e) => {
    if (endet) return; e.preventDefault(); endet = true;
    const zu = Promise.all([werkstatt ? werkstatt.beende() : null, schnittstelle ? schnittstelle.beende() : null]);
    Promise.race([zu, new Promise((r) => { setTimeout(r, 9000); })]).catch((f) => notiere('Ende', f)).finally(() => {
      if (nochmal && nochmal !== 'nein') app.relaunch({ args: [...process.argv.slice(1).filter((x) => x !== '--hintergrund'), ...(nochmal === 'hintergrund' ? ['--hintergrund'] : [])] });
      app.exit(0);
    });
  });
  app.whenReady().then(starte).catch((e) => { notiere('Start', e); dialog.showErrorBox(NAME, `Die Werkstatt lässt sich nicht starten.\n\n${e.message}`); app.exit(1); });
}
