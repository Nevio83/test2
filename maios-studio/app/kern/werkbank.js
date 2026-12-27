// Die Werkbank rechnet die Bilder eines Stils. Sie läuft als eigener Prozess, damit die App dabei bedienbar bleibt
// und ein Absturz der Grafik nichts mitreißt: Studio --werkbank=<auftrag.json> [--ohne-grafikkarte]
//
// Die Vorlage läuft in einem unsichtbaren Fenster von genau 1080 × 1920 Punkten, unabhängig vom Bildschirm. Für jedes Bild
// wird ihre Uhr gestellt; eine kleine Farbmarke in der Ecke beweist, dass das gemalte Bild wirklich das neue ist.

const { app, protocol, session } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { stilDatei, folgeEltern, TYPEN } = require('./pfade.js');
const ff = require('./ffmpeg.js');
const { BILD } = require('./film.js');
const { faerbeDatei } = require('./farbton.js');
const { unsichtbar, ausschnitt, markenStil, markenFarben, zeigt, verdecke } = require('./fenster.js');

const B = 1080, H = 1920, KANTE = 4;
const schalter = (n) => { const a = process.argv.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : null; };
const auftrag = JSON.parse(fs.readFileSync(schalter('werkbank'), 'utf8'));
const melde = (d) => process.stdout.write(`@@${JSON.stringify(d)}\n`);
const schluss = (code) => { process.stdout.write('', () => app.exit(code)); setTimeout(() => app.exit(code), 1500); };
const warte = (ms) => new Promise((ja) => setTimeout(ja, ms));

app.setPath('userData', path.join(auftrag.ordner, `profil-${process.pid}`));
folgeEltern(() => app.exit(9));
app.commandLine.appendSwitch('disable-component-update');
app.commandLine.appendSwitch('enable-unsafe-swiftshader');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('disable-checker-imaging');            // große Fotos gleich malen, nicht erst ein Bild später
if (process.argv.includes('--ohne-grafikkarte')) app.disableHardwareAcceleration();
protocol.registerSchemesAsPrivileged([{ scheme: 'maios', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

const KOPF = { 'Content-Security-Policy': "default-src 'self' data: blob: 'unsafe-inline'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'" };

/** Dateien des Stils; mit ?ton= kommen Vorlage und Maler umgefärbt. */
async function liefere(anfrage) {
  const { pathname: pfad, searchParams } = new URL(anfrage.url), ton = searchParams.get('ton'), datei = pfad === '/products.json' ? auftrag.liste : stilDatei(pfad, auftrag.ordner);
  try {
    if (!datei) throw new Error('gesperrt');
    const inhalt = await fs.promises.readFile(datei);
    return new Response(ton ? faerbeDatei(inhalt.toString('utf8'), ton, pfad) : inhalt, { headers: { ...KOPF, 'Content-Type': TYPEN[path.extname(datei).toLowerCase()] || 'application/octet-stream' } });
  } catch { return new Response(`fehlt: ${pfad}`, { status: 404, headers: KOPF }); }
}

const marke = (i) => [8 + (i % 16) * 15, 8 + ((i >> 4) % 16) * 15, 8 + ((i >> 8) % 16) * 15];

class Buehne {
  constructor() {
    this.fenster = unsichtbar(B, H, { teiler: 4 });
    this.w = this.fenster.webContents;
    this.bild = null;
    this.weck = null;
    this.nr = 0;
    this.w.setFrameRate(240);
    this.w.on('paint', (_e, _r, b) => { this.bild = b; if (this.weck) this.weck(); });
    this.w.on('console-message', (e) => { if (e.level === 'error' || e.level === 'warning') melde({ seite: String(e.message).slice(0, 400) }); });
    this.w.on('render-process-gone', (_e, d) => { melde({ fehler: `Die Vorlage ist abgestürzt (${d.reason})`, art: 'absturz' }); schluss(3); });
  }

  js(text) { return this.w.executeJavaScript(text, true); }

  async lade(adresse) {
    await this.w.loadURL(adresse);
    for (let i = 0; ; i++) {
      const s = await this.js('({ f: window.__fehler || null, r: window.__ready === true })');
      if (s.f) throw new Error(String(s.f));
      if (s.r) break;
      if (i > 1800) throw new Error('Die Vorlage wird nicht fertig.');
      await warte(50);
    }
    await this.js(`{ const m = document.createElement('div');
      m.style.cssText = '${markenStil(B, H, KANTE)}';
      document.documentElement.appendChild(m);
      window.__stelle = async (farbe, gegen, t) => {
        try { const r = window.__frame(t); if (r && r.then) await Promise.race([r, new Promise((j) => setTimeout(j, 60))]); } catch (f) { window.__gestolpert = String(f); return; }
        m.style.background = farbe; m.style.borderColor = gegen;
      }; } 0;`);
    return this.js('({ dauer: window.__dauer, ereignisse: window.__events || [] })');
  }

  /** Bild zur Zeit t als BGRA. Die Marke in der Ecke wird mit dem Punkt daneben überdeckt. */
  async nimm(t) {
    const m = marke(this.nr++ % 4096);
    await this.js(`window.__stelle(${JSON.stringify(markenFarben(m)).slice(1, -1)}, ${t.toFixed(5)}); 0`);
    const ab = Date.now();
    for (;;) {
      if (this.bild) {
        const roh = ausschnitt(this.bild, B, H);
        if (roh && zeigt(roh, KANTE, m)) return verdecke(roh, B, H, KANTE);
        const g = this.bild.getSize(1);
        this.letztes = `${g.width}x${g.height}${roh ? `, Marke ${[2, 1, 0].map((i) => roh[roh.length - 4 + i])} statt ${m}` : ''}`;
        this.bild = null;
      }
      if (Date.now() - ab > 40000) throw new Error(`Kein neues Bild vom Grafiksystem (${this.letztes || 'gar keins'}).`);
      const still = await new Promise((ja) => {
        const u = setTimeout(() => { this.weck = null; this.w.invalidate(); ja(true); }, 250);
        this.weck = () => { clearTimeout(u); this.weck = null; ja(false); };
      });
      const f = still && await this.js('window.__gestolpert');
      if (f) throw new Error(`Die Vorlage stolpert bei Sekunde ${t.toFixed(2)}: ${f}`);
    }
  }

  jpeg(breite, guete) {
    const { nativeImage } = require('electron');
    const b = nativeImage.createFromBitmap(this.roh, { width: B, height: H });
    return (breite === B ? b : b.resize({ width: breite, quality: 'good' })).toJPEG(guete);
  }
}

async function film(buehne, info) {
  const fps = auftrag.fps || 30, n = Math.round(info.dauer * fps), von = Math.floor(n * auftrag.teil / auftrag.teile), bis = Math.floor(n * (auftrag.teil + 1) / auftrag.teile);
  // Jeder Teil beginnt mit vollem Puffer (0,9 s extra), deshalb zählt er bei der Dateigröße mit
  const rate = Math.round(Math.min(14e6, Math.max(2e6, (auftrag.mb * 8e6 - 240e3 * info.dauer) / (info.dauer + .9 * auftrag.teile))));
  const { p, ende } = ff.starte([
    '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', `${B}x${H}`, '-r', String(fps), '-i', 'pipe:0',
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p',
    ...BILD, '-preset', auftrag.preset || 'medium', '-crf', String(auftrag.crf || 17), '-maxrate', String(rate), '-bufsize', String(rate), '-g', String(fps * 2), auftrag.ziel
  ]);
  let fehler = null, zuletzt = 0;
  ende.catch((f) => { fehler = f; });
  for (let i = von; i < bis; i++) {
    if (fehler) throw fehler;
    const roh = await buehne.nimm(i / fps);
    if (!p.stdin.write(roh)) await new Promise((ja) => { p.stdin.once('drain', ja); ende.then(ja, ja); });
    const s = { bild: i - von + 1, von: bis - von };
    if (auftrag.vorschau && Date.now() - zuletzt > 700) {
      zuletzt = Date.now();
      buehne.roh = roh;
      s.vorschau = buehne.jpeg(270, 72).toString('base64');
    }
    melde(s);
  }
  p.stdin.end();
  await ende;
}

async function bilder(buehne, info) {
  for (const { t, datei, breite, guete } of auftrag.bilder) {
    buehne.roh = await buehne.nimm(Math.min(t < 0 ? info.dauer + t : t, info.dauer - .02));
    fs.writeFileSync(datei, buehne.jpeg(breite || B, guete || 92));
    melde({ bildDatei: datei });
  }
}

app.on('window-all-closed', () => {});
app.whenReady().then(async () => {
  // Hier darf nichts ins Netz
  session.defaultSession.setSpellCheckerEnabled(false);
  session.defaultSession.webRequest.onBeforeRequest((d, weiter) => weiter({ cancel: !/^(maios|data|blob|devtools):/.test(d.url) }));
  protocol.handle('maios', liefere);
  const buehne = new Buehne(), info = await buehne.lade(`maios://stil${auftrag.vorlage}${auftrag.vorlage.includes('?') ? '&' : '?'}cfg=/auftrag/${encodeURIComponent(auftrag.cfg)}`);
  melde({ bereit: true, dauer: info.dauer, ereignisse: info.ereignisse });
  if (auftrag.bilder) await bilder(buehne, info);
  if (auftrag.ziel) await film(buehne, info);
  melde({ fertig: true });
  schluss(0);
}).catch((f) => { melde({ fehler: f.message, stapel: String(f.stack).slice(0, 1200) }); schluss(1); });
