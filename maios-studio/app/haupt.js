// Hauptprozess von Maios Studio: Fenster, eigene Adresse maios://, Befehle der Oberfläche. Gerechnet wird in der Werkstatt.

const { app, BrowserWindow, protocol, net, ipcMain, shell, clipboard, dialog, session, screen, Menu, powerSaveBlocker, nativeTheme, nativeImage } = require('electron');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { Readable } = require('node:stream');
const { Ablage, beschreibbar } = require('./kern/ablage.js');
const { Shop } = require('./kern/shop.js');
const { Werkstatt, verstaendlich, fassung } = require('./kern/werkstatt.js');
const { Entwurf } = require('./kern/entwurf.js');
const { Texthelfer } = require('./kern/texthelfer.js');
const { WURZEL, STILMENUE, TYPEN, teile } = require('./kern/pfade.js');
const menue = require('./stile/menue.js');
const { saeubere } = require('./stile/wunsch.js');
const { verstehe } = require('./stile/stichworte.js');

const OBERFLAECHE = path.join(__dirname, 'oberflaeche');
const HERKUNFT = 'maios://app';
const TEST = process.env.MAIOS_TEST === '1';
const PAPIER = '#F3F1EA', TINTE = '#17191C', KOPFHOEHE = 48;

// Nur diese Seiten öffnet die App im Browser
const SEITEN = {
  tiktok: 'https://www.tiktok.com/tiktokstudio/upload',
  shop: 'https://maiosshop.com'
};

const KOPF = {
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self'; connect-src 'self'; font-src 'self'; frame-src maios://buehne; "
    + "base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff'
};

if (process.env.MAIOS_ORDNER) app.setPath('userData', path.join(process.env.MAIOS_ORDNER, 'daten'));
protocol.registerSchemesAsPrivileged([{ scheme: 'maios', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } }]);
nativeTheme.themeSource = 'light';
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('disable-component-update');
app.commandLine.appendSwitch('enable-unsafe-swiftshader');          // die Vorschau der 3D-Stile läuft auch ohne Grafikkarte, geladen werden nur eigene Seiten
// Der Shop sieht einen gewöhnlichen Browser, keinen Namen der App
app.userAgentFallback = app.userAgentFallback.replace(/\S+ (?=Chrome\/)/, '');

let fenster = null, ablage, shop, werkstatt, entwurf, helfer;

/** Datei ausliefern, auch in Stücken, damit man in Videos springen kann. */
async function liefere(datei, anfrage) {
  const s = await fsp.stat(datei).catch(() => null);
  if (!s || !s.isFile()) return new Response('fehlt', { status: 404, headers: KOPF });
  const kopf = { ...KOPF, 'Content-Type': TYPEN[path.extname(datei).toLowerCase()] || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' };
  const m = /^bytes=(\d*)-(\d*)$/.exec(anfrage.headers.get('range') || '');
  let von = 0, bis = s.size - 1, status = 200;
  if (m && (m[1] || m[2]) && s.size) {
    if (m[1]) { von = +m[1]; if (m[2]) bis = Math.min(+m[2], bis); } else von = Math.max(0, s.size - +m[2]);
    if (von > bis) return new Response(null, { status: 416, headers: { ...KOPF, 'Content-Range': `bytes */${s.size}` } });
    status = 206;
    kopf['Content-Range'] = `bytes ${von}-${bis}/${s.size}`;
  }
  kopf['Content-Length'] = String(s.size ? bis - von + 1 : 0);
  if (!s.size || anfrage.method === 'HEAD') return new Response(null, { status, headers: kopf });
  return new Response(Readable.toWeb(fs.createReadStream(datei, { start: von, end: bis })), { status, headers: kopf });
}

/** /menue/… ist das Stil-Menü aus dem Repo, /datei/<id> und /plakat/<name> die Sammlung, alles andere die Oberfläche. */
function ort(pfad) {
  const t = teile(pfad);
  if (!t) return null;
  if (t[0] === 'menue') return path.join(STILMENUE, ...t.slice(1));
  if (t.length === 2 && t[0] === 'datei') { const e = ablage.finde(t[1]); return e ? e.datei : null; }
  if (t.length === 2 && t[0] === 'plakat') return path.join(ablage.daten, 'plakate', t[1]);
  return path.join(OBERFLAECHE, ...(t.length ? t : ['index.html']));
}

const sende = (kanal, daten) => { if (fenster && !fenster.isDestroyed()) fenster.webContents.send(kanal, daten); };

/** Befehle der Oberfläche. Nur unsere eigene Seite darf sie rufen. */
function befehle(liste) {
  for (const [name, tu] of Object.entries(liste)) {
    ipcMain.handle(name, async (e, ...werte) => {
      if (!e.senderFrame || !e.senderFrame.url.startsWith(HERKUNFT + '/')) throw new Error('Nicht erlaubt');
      try { return { ok: await tu(...werte) }; } catch (f) { console.error(name, f); return { fehler: verstaendlich(f) }; }
    });
  }
}

const wach = {};
/** Solange etwas läuft, geht der Rechner nicht schlafen. */
function halteWach(was, laeuft) {
  if (laeuft) wach[was] ??= powerSaveBlocker.start('prevent-app-suspension');
  else if (wach[was] !== undefined) { powerSaveBlocker.stop(wach[was]); delete wach[was]; }
}
/** Stand eines Auftrags weitergeben: ans Fenster und an die Taskleiste. */
function gibStand(a) {
  const { ergebnis, ...rest } = a;
  sende('arbeit', { ...rest, ergebnis: ergebnis ? ergebnis.id : null });
  const laeuft = werkstatt.offen > 0;
  halteWach('video', laeuft);
  if (!fenster || fenster.isDestroyed()) return;
  fenster.setProgressBar(laeuft ? Math.max(.02, a.stand === 'laeuft' ? a.anteil : 0) : -1);
  if ((a.stand === 'fertig' || a.stand === 'fehler') && !fenster.isFocused()) fenster.flashFrame(true);
}

/** Stand des Texthelfers: ob sein Modell da ist, wie weit es geladen ist. */
function gibHelfer(stand) { sende('texthelfer', { stand }); halteWach('modell', stand.art === 'laedt'); }

const satz = (t) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, 300);
const vomShop = (ids) => ids.map((id) => shop.liste().find((p) => p.id === Number(id))).filter(Boolean);

function richteEin() {
  befehle({
    'info': () => ({ version: app.getVersion(), ordner: ablage.videos }),
    'stile': () => menue,
    'produkte': () => shop.menue(),
    'einstellungen:lies': () => ablage.lies().menue || {},
    'einstellungen:setze': (teil) => ablage.schreib({ menue: { ...ablage.lies().menue, ...Object.fromEntries(Object.entries(teil).filter(([k]) => ['stimme', 'sprecher'].includes(k))) } }),
    'ordner:waehle': async () => {
      const w = await dialog.showOpenDialog(fenster, { title: 'Ordner für deine Videos', defaultPath: ablage.videos, properties: ['openDirectory', 'createDirectory'] });
      if (w.canceled) return ablage.videos;
      if (!await beschreibbar(w.filePaths[0])) throw new Error('In diesen Ordner lässt Windows die App nicht schreiben. Nimm bitte einen anderen.');
      await ablage.schreib({ ordner: w.filePaths[0] });
      return ablage.videos;
    },
    'ordner:oeffne': async () => { const f = await shell.openPath(await ablage.ziel()); if (f) throw new Error(f); },
    'seite': (name) => { if (!Object.hasOwn(SEITEN, name)) throw new Error('Unbekannte Seite'); return shell.openExternal(SEITEN[name]); },
    'kopiere': (text) => clipboard.writeText(String(text)),

    'mache': async (liste) => {
      if (!Array.isArray(liste) || !liste.length || liste.some((a) => !menue.kann.includes(a.stil))) throw new Error('Diesen Stil gibt es in der App noch nicht.');
      helfer.schliesse();                                          // Speicher und Rechenzeit gehören jetzt dem Video
      return (await werkstatt.mache(liste)).map((a) => ({ ...a }));
    },
    // Film ansehen, bevor er gerechnet wird; ohne folge die nächste Fassung, die es noch nicht gab
    'entwurf': async ({ stil, produkte = [], folge, wunsch, stimme }) => {
      if (!menue.kann.includes(stil)) throw new Error('Diesen Stil gibt es in der App noch nicht.');
      const ids = produkte.map(Number), f = fassung(folge) || werkstatt.naechste(stil, ids);
      return { folge: f, ...await entwurf.mache({ stil, produkte: ids, folge: f, wunsch: saeubere(wunsch), stimme: !!stimme }) };
    },
    // Wunschfeld im Fenster „Anpassen“
    'verstehe': ({ text, produkte = [] }) => verstehe(String(text).slice(0, 500), vomShop(produkte), menue.musik),
    'texthelfer:stand': () => helfer.stand(),
    'texthelfer:hole': () => { helfer.hole(); return helfer.stand(); },
    'texthelfer:halt': () => helfer.halt(),
    'texthelfer:loesche': () => helfer.loesche(),
    'texthelfer:bereite': () => { if (helfer.da()) helfer.bereite(); },
    'texthelfer:still': () => helfer.still(),
    // Texte neu schreiben lassen; fertige Sätze kommen schon vor dem Ende über den Kanal „texthelfer“
    'texthelfer:schreib': ({ nr, stil, produkte = [], bild, erzaehlt = [], wunsch, namen = [], jetzt, idee, nur, nochmal, nicht = [] }) => helfer.schreib({
      stil: String(stil), produkte: vomShop(produkte), bild: satz(bild), erzaehlt: erzaehlt.map(satz), wunsch: satz(wunsch), namen: namen.map(String), jetzt: Object.fromEntries(Object.entries(jetzt || {}).map(([k, t]) => [k, satz(t)])), idee: satz(idee), nur: nur ? String(nur) : undefined, nochmal: Number(nochmal) || 0, nicht: nicht.map(satz)
    }, (teil) => sende('texthelfer', { nr, ...teil })),
    'brich': (id) => werkstatt.brich(id),
    'arbeit': () => werkstatt.auftraege.filter((a) => a.stand === 'wartet' || a.stand === 'laeuft').map(({ ergebnis: _e, ...a }) => a),

    'sammlung': () => ablage.liste().filter((e) => e.stil),
    'sammlung:zeige': (id) => { const e = ablage.finde(id); if (e) shell.showItemInFolder(e.datei); },
    // Datei aus der App in ein anderes Fenster ziehen, zum Beispiel in TikTok Studio
    'sammlung:zieh': (id) => {
      const e = ablage.finde(id);
      if (!e) return;
      const bild = nativeImage.createFromPath(path.join(ablage.daten, 'plakate', e.plakat || ''));
      fenster.webContents.startDrag({ file: e.datei, icon: bild.isEmpty() ? nativeImage.createFromPath(path.join(OBERFLAECHE, 'symbol', '256.png')).resize({ width: 64 }) : bild.resize({ width: 72 }) });
    },
    'sammlung:text': async (id, text) => { const e = ablage.finde(id); if (e) await ablage.aendere(id, { beitrag: { ...e.beitrag, eigen: String(text) } }); },
    'sammlung:loesche': async (id) => {
      const e = ablage.finde(id);
      if (!e) return;
      for (const d of [e.datei, e.ohneMusik]) if (d && fs.existsSync(d)) await shell.trashItem(d);
      await ablage.vergiss(id);
    }
  });
}

function oeffneFenster() {
  // Auf kleinen Laptops gleich den ganzen Bildschirm nehmen
  const platz = screen.getPrimaryDisplay().workAreaSize, alt = ablage.lies().fenster;
  // Der Bildschirm vom letzten Mal kann inzwischen abgesteckt sein
  const da = alt && screen.getAllDisplays().some(({ workArea: a }) => alt.x < a.x + a.width - 120 && alt.x + alt.width > a.x + 120 && alt.y > a.y - 20 && alt.y < a.y + a.height - 120);
  const g = da ? alt : { width: Math.min(1400, platz.width), height: Math.min(920, platz.height), gross: platz.width < 1600 || platz.height < 940 };
  fenster = new BrowserWindow({
    ...g, minWidth: 720, minHeight: 560, show: false, backgroundColor: PAPIER, title: 'Maios Studio',
    ...(process.platform === 'win32' ? {} : { icon: path.join(OBERFLAECHE, 'symbol', '256.png') }), // unter Windows gilt das Symbol der Exe
    titleBarStyle: 'hidden', titleBarOverlay: { color: PAPIER, symbolColor: TINTE, height: KOPFHOEHE - 1 },
    webPreferences: { preload: path.join(__dirname, 'vorspann.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false }
  });
  if (g.gross) fenster.maximize();
  fenster.once('ready-to-show', () => fenster.show());
  fenster.on('focus', () => fenster.flashFrame(false));
  fenster.on('close', (e) => {
    if (werkstatt.offen && !TEST) {
      const w = dialog.showMessageBoxSync(fenster, { type: 'question', title: 'Maios Studio', message: 'Es wird gerade noch ein Video gemacht.', detail: 'Wenn du jetzt schließt, bricht es ab.', buttons: ['Weitermachen', 'Trotzdem schließen'], defaultId: 0, cancelId: 0, noLink: true });
      if (w === 0) { e.preventDefault(); return; }
    }
    ablage.schreib({ fenster: { ...fenster.getNormalBounds(), gross: fenster.isMaximized() } });
  });
  fenster.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  fenster.webContents.on('will-navigate', (e) => e.preventDefault());
  fenster.webContents.on('render-process-gone', (_e, d) => { if (d.reason !== 'clean-exit') fenster.webContents.reload(); });
  fenster.loadURL(HERKUNFT + '/');
}

/** Ordner für die Videos in der Reihenfolge, in der die App sie versucht. */
function ordner() {
  const hole = (n) => { try { return app.getPath(n); } catch { return null; } };
  const orte = process.env.MAIOS_ORDNER ? [process.env.MAIOS_ORDNER] : [hole('videos'), hole('home')];
  return [...orte.filter(Boolean).map((o) => path.join(o, 'Maios Studio')), path.join(app.getPath('userData'), 'Videos')];
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (fenster) { if (fenster.isMinimized()) fenster.restore(); fenster.focus(); } });
  app.on('window-all-closed', () => app.quit());
  // Erst zu Ende schreiben, dann beenden
  let geschrieben = false;
  app.on('will-quit', (e) => {
    if (geschrieben || !ablage) return;
    e.preventDefault();
    werkstatt.brichAlles();
    helfer.halt();
    helfer.schliesse();
    ablage.ruhe().then(() => { geschrieben = true; app.quit(); });
  });
  app.whenReady().then(async () => {
    if (!process.argv.includes('--menue')) Menu.setApplicationMenu(null);
    ablage = new Ablage({ daten: app.getPath('userData'), ordner: ordner() });
    await ablage.raeumeAuf().catch(() => {});
    shop = new Shop({ ablage, hole: (url, wahl) => net.fetch(url, wahl), liste: path.join(WURZEL, 'products.json'), inhalte: require('./stile/inhalte.js') });
    werkstatt = new Werkstatt({ ablage, shop, melde: gibStand });
    entwurf = new Entwurf({ shop });
    helfer = new Texthelfer({ ordner: path.join(app.getPath('userData'), 'texthelfer'), hole: (url, wahl) => net.fetch(url, wahl), melde: gibHelfer });
    session.defaultSession.setPermissionRequestHandler((_w, _p, ja) => ja(false));
    session.defaultSession.setSpellCheckerEnabled(false);      // sonst holt Chromium Wörterbücher bei Google
    session.defaultSession.setSpellCheckerLanguages([]);
    protocol.handle('maios', async (anfrage) => {
      const u = new URL(anfrage.url), p = u.host === 'app' ? ort(u.pathname) : null;
      if (u.host === 'buehne') return entwurf.liefere(anfrage);
      return p ? liefere(p, anfrage) : new Response('fehlt', { status: 404, headers: KOPF });
    });
    richteEin();
    oeffneFenster();
    if (!TEST) shop.frische().then((l) => sende('produkte', l)).catch((f) => console.log('Preise und Bestand bleiben auf dem letzten Stand:', f.message));
  });
}
