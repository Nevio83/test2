// Probelauf mit der gebauten App: rechnet echte Filme und bedient die Oberfläche so, wie es ein Mensch täte.
//   node werkzeug/windows/probelauf.mjs filme cel-anime-80s:61:frau route:58:ohne     ganze Filme, je mit Bogen
//   node werkzeug/windows/probelauf.mjs bogen [stil[:id] …]                          Standbilder aller oder einzelner Stile
//   node werkzeug/windows/probelauf.mjs app cel-anime-80s:61                         App öffnen, Stil antippen, „Video machen“
// Unter Windows läuft bau/Maios Studio-win32-x64 (vorher „npm run bauen -- --ohne-installer“) oder der Programmordner in
// MAIOS_PROGRAMM, unter Linux Electron aus node_modules.
// Alles landet in bau/probe/. Bei jedem Push macht das .github/workflows/maios-studio.yml auf einem Windows mit 150 % Anzeigegröße.

import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const wurzel = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), ziel = path.join(wurzel, 'bau', 'probe'), req = createRequire(import.meta.url);
const win = process.platform === 'win32', bau = path.resolve(process.env.MAIOS_PROGRAMM || path.join(wurzel, 'bau', 'Maios Studio-win32-x64'));
const programm = win ? path.join(bau, 'Maios Studio.exe') : req('electron'), app = win ? path.join(bau, 'resources', 'app', 'app') : path.join(wurzel, 'app');
const ffmpeg = win ? path.join(bau, 'resources', 'ffmpeg', 'ffmpeg.exe') : 'ffmpeg', schalter = [process.env.MAIOS_SCHALTER, win ? '' : '--no-sandbox'].filter(Boolean).join(' ');
const umgebung = { ...process.env, MAIOS_FFMPEG: ffmpeg, MAIOS_SCHALTER: schalter };
const liste = JSON.parse(fs.readFileSync(req(path.join(app, 'kern', 'pfade.js')).WURZEL + '/products.json', 'utf8'));
const warte = (ms) => new Promise((ja) => setTimeout(ja, ms));
const ff = (...a) => execFileSync(ffmpeg, ['-hide_banner', '-nostdin', '-v', 'error', '-y', ...a], { stdio: ['ignore', 'pipe', 'inherit'] });
fs.mkdirSync(ziel, { recursive: true });

/** Ein Auftrag über den echten Meister, wie ihn die App startet. */
async function meister(name, auftrag) {
  const ordner = path.join(ziel, name), datei = path.join(ordner, 'auftrag.json'), ab = Date.now();
  fs.rmSync(ordner, { recursive: true, force: true });
  fs.mkdirSync(ordner, { recursive: true });
  fs.writeFileSync(path.join(ordner, 'products.json'), JSON.stringify(liste));
  fs.writeFileSync(datei, JSON.stringify({ saat: 1, stimme: 'ohne', liste: path.join(ordner, 'products.json'), grafik: true, ...auftrag }));
  const k = spawn(programm, [path.join(app, 'kern', 'meister.js'), datei], { stdio: ['pipe', 'pipe', 'pipe'], env: { ...umgebung, ELECTRON_RUN_AS_NODE: '1' } });
  let text = '';
  k.stdout.on('data', (d) => { text += d; });
  k.stderr.on('data', (d) => { text += d; });
  const code = await new Promise((ja) => k.on('close', ja)), zeilen = text.split('\n').filter((z) => z.startsWith('@@')).map((z) => JSON.parse(z.slice(2)));
  const fertig = zeilen.find((z) => z.fertig)?.fertig, hinweise = zeilen.filter((z) => z.hinweis || z.fehler).map((z) => z.hinweis || z.fehler);
  console.log(`${fertig && !code ? '✅' : '❌'} ${name}${auftrag.produkte.length ? `, Produkt ${auftrag.produkte}` : ''}: ${Math.round((Date.now() - ab) / 1000)} s${fertig?.dauer ? `, Film ${fertig.dauer.toFixed(1)} s` : ''}${hinweise.length ? `\n   ${[...new Set(hinweise)].join('\n   ')}` : ''}`);
  if (!fertig || code) { process.exitCode = 1; console.log(text.split('\n').filter((z) => !/"vorschau"/.test(z)).slice(-15).join('\n').slice(0, 4000)); return null; }
  return { ordner, ...fertig };
}

const kachle = (bilder, wie, aus) => ff(...bilder.flatMap((b) => ['-i', b]), '-filter_complex', `${bilder.map((_, i) => `[${i}]scale=216:384[a${i}];`).join('')}${bilder.map((_, i) => `[a${i}]`).join('')}${wie}=inputs=${bilder.length}`, '-q:v', '4', aus);

async function filme(arg) {
  for (const a of arg) {
    const [stil, id, stimme = 'ohne'] = a.split(':'), f = await meister(`film-${stil}`, { stil, produkte: Number(id) ? [Number(id)] : [], stimme });
    if (!f) continue;
    for (const p of f.pruefung.filter((x) => !x.ok)) { process.exitCode = 1; console.log(`❌ ${stil}: ${JSON.stringify(p)}`); }
    ff('-i', f.film, '-vf', `fps=16/${f.dauer},scale=216:384,tile=8x2`, '-frames:v', '1', '-q:v', '4', path.join(ziel, `film-${stil}.jpg`));
    fs.copyFileSync(f.film, path.join(ziel, `film-${stil}.mp4`));
    fs.rmSync(f.ordner, { recursive: true });
  }
}

/** Die Produkte, unter denen die App für diesen Stil wählt. Leer bei Stilen, die sich ihre Produkte selbst suchen. */
function passend(stil) {
  const { kann, passt } = req(path.join(app, 'stile', 'menue.js')), { STILMENUE } = req(path.join(app, 'kern', 'pfade.js')), inhalte = req(path.join(app, 'stile', 'inhalte.js'));
  if (!kann.includes(stil)) throw new Error(`Diesen Stil gibt es nicht: ${stil}`);
  globalThis.window ||= {};
  for (const d of ['stile.js', 'neue-stile.js']) req(path.join(STILMENUE, d));
  const p = passt[stil] || [...window.STILE, ...window.NEUE].find((x) => x.id === stil).passt;
  return p === 'mehrere' || p === 'marke' ? [] : liste.filter((x) => x.inStock !== false && !x.fehltImShop && inhalte[x.id] && (p === 'alle' || p.includes(x.id))).map((x) => x.id);
}

async function bogen(arg) {
  const stile = arg.length ? arg : req(path.join(app, 'stile', 'menue.js')).kann, da = [];
  for (const [i, a] of stile.entries()) {
    const [stil, wunsch] = a.split(':'), ids = passend(stil), id = Number(wunsch) || ids[i % ids.length], f = await meister(`bild-${stil}`, { stil, produkte: id ? [id] : [], nurBilder: [0, .5, 1.6, 3.4, 6, 9, 12, -.4] });
    if (!f) continue;
    da.push(`bogen-${stil}.jpg`);
    kachle(fs.readdirSync(f.ordner).filter((x) => /^still-.*jpg$/.test(x)).sort().map((x) => path.join(f.ordner, x)), 'hstack', path.join(ziel, da.at(-1)));
    fs.rmSync(f.ordner, { recursive: true });
  }
  // Alle auf einen Blick, je Zeile zwei Stile
  const liste = path.join(ziel, 'uebersicht.txt');
  fs.writeFileSync(liste, da.map((d) => `file ${d}\n`).join(''));
  ff('-f', 'concat', '-i', liste, '-vf', `scale=864:192,tile=2x${Math.ceil(da.length / 2)}`, '-frames:v', '1', '-q:v', '9', path.join(ziel, 'uebersicht.jpg'));
}

/** Öffnet die App, wählt im Menü und wartet auf das fertige Video. */
async function bediene([a]) {
  const [stil, id] = a.split(':'), daten = path.join(ziel, 'app'), tor = 9333;
  fs.rmSync(daten, { recursive: true, force: true });
  fs.mkdirSync(daten, { recursive: true });
  const k = spawn(programm, [...(win ? [] : [wurzel]), ...schalter.split(' ').filter(Boolean), `--remote-debugging-port=${tor}`], { stdio: 'ignore', env: { ...umgebung, MAIOS_ORDNER: daten, MAIOS_TEST: '1' } });
  try {
    let seite;
    for (let i = 0; i < 100 && !seite; i++) { await warte(500); seite = await fetch(`http://127.0.0.1:${tor}/json`).then((r) => r.json()).then((l) => l.find((s) => s.url.startsWith('maios://app'))).catch(() => null); }
    if (!seite) throw new Error('Die App geht nicht auf.');
    const draht = new WebSocket(seite.webSocketDebuggerUrl), offen = new Map();
    await new Promise((ja, nein) => { draht.onopen = ja; draht.onerror = nein; });
    let nr = 0;
    draht.onmessage = (e) => { const m = JSON.parse(e.data); if (offen.has(m.id)) { offen.get(m.id)(m); offen.delete(m.id); } };
    const ruf = (method, params = {}) => new Promise((ja) => { offen.set(++nr, ja); draht.send(JSON.stringify({ id: nr, method, params })); });
    const js = async (t) => { const r = (await ruf('Runtime.evaluate', { expression: t, awaitPromise: true, returnByValue: true })).result; if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || t); return r.result.value; };
    const foto = async (n) => fs.writeFileSync(path.join(ziel, `app-${n}.jpg`), Buffer.from((await ruf('Page.captureScreenshot', { format: 'jpeg', quality: 80 })).result.data, 'base64'));
    const bis = async (was, t, ms) => { for (const ab = Date.now(); ;) { if (await js(t)) return; if (Date.now() - ab > ms) throw new Error(`Die App braucht zu lange: ${was}`); await warte(500); } };
    await bis('Menü', 'document.body.hasAttribute("data-bereit")', 60000);
    const anzeige = await js('devicePixelRatio * 100'), soll = Number(process.env.ANZEIGE || anzeige);
    console.log(`App offen, Anzeige ${anzeige} %, Fenster ${await js('innerWidth + "x" + innerHeight')}`);
    if (anzeige !== soll) throw new Error(`Die Anzeige sollte auf ${soll} % stehen, so prüft der Lauf nichts.`);
    await js(`document.querySelector('.karte[data-id="${stil}"]') || document.querySelector('#teile [data-neu="1"]').click()`);
    await js(`{ const p = document.getElementById('produkt'); p.value = '${id}'; p.dispatchEvent(new Event('change', { bubbles: true })); }`);
    await js(`document.querySelector('.karte[data-id="${stil}"]').click(); document.querySelector('#stimme [data-wert="mit"]').click()`);
    await warte(1500);
    await foto('1-auswahl');
    const ab = Date.now();
    await js('document.getElementById("machen").click()');
    await warte(25000);
    await foto('2-rechnet');
    await bis('Video', 'document.querySelector("#blatt .film video, #blatt [role=alert]")', 25 * 60000);
    await warte(2000);
    await foto('3-fertig');
    const fehler = await js('document.querySelector("#blatt [role=alert]")?.textContent');
    if (fehler) throw new Error(`Die App meldet: ${fehler}`);
    const [e] = JSON.parse(fs.readFileSync(path.join(daten, 'daten', 'sammlung.json'), 'utf8')), spielt = await js('(() => { const v = document.querySelector("#blatt .film video"); return `${v.videoWidth}x${v.videoHeight}, ${v.duration.toFixed(1)} s`; })()');
    fs.copyFileSync(e.datei, path.join(ziel, `app-${stil}.mp4`));
    console.log(`✅ App: ${stil} mit Produkt ${id} nach ${Math.round((Date.now() - ab) / 1000)} s, spielt mit ${spielt}, Prüfung: ${JSON.stringify(e.pruefung)}`);
  } finally { k.kill(); }
}

const [was, ...arg] = process.argv.slice(2), tu = { filme, bogen, app: bediene }[was];
if (!tu) throw new Error('filme, bogen oder app?');
await tu(arg);
