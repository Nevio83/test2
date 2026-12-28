// Probelauf mit der gebauten App: rechnet echte Filme und bedient die Oberfläche so, wie es ein Mensch täte.
//   node werkzeug/windows/probelauf.mjs filme cel-anime-80s:61:frau:2 route:58     ganze Filme, je mit Bogen: Stil, Produkt, Stimme, Fassung
//   node werkzeug/windows/probelauf.mjs bogen [stil[:id] …]                        Standbilder aller oder einzelner Stile
//   node werkzeug/windows/probelauf.mjs app cel-anime-80s:61                       App bedienen: Produkt wählen, anpassen, Video machen, noch einmal anders
//   node werkzeug/windows/probelauf.mjs texthelfer silent-film:92 "Oma kommt"      Texthelfer laden (4,2 GB) und nach diesem Wunsch schreiben lassen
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
  fs.writeFileSync(datei, JSON.stringify({ folge: { stil: 1, produkt: 1 }, stimme: 'ohne', liste: path.join(ordner, 'products.json'), grafik: true, ...auftrag }));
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
    const [stil, id, stimme = 'ohne', n = 1] = a.split(':'), f = await meister(`film-${stil}`, { stil, produkte: Number(id) ? [Number(id)] : [], stimme, folge: { stil: Number(n), produkt: Number(n) } });
    if (!f) continue;
    for (const p of f.pruefung.filter((x) => !x.ok)) { process.exitCode = 1; console.log(`❌ ${stil}: ${JSON.stringify(p)}`); }
    ff('-i', f.film, '-vf', `fps=16/${f.dauer},scale=216:384,tile=8x2`, '-frames:v', '1', '-q:v', '4', path.join(ziel, `film-${stil}.jpg`));
    fs.copyFileSync(f.film, path.join(ziel, `film-${stil}.mp4`));
    fs.rmSync(f.ordner, { recursive: true });
  }
}

/** Alles, was die App anbietet. */
const angebot = liste.filter((x) => x.inStock !== false && !x.fehltImShop && req(path.join(app, 'stile', 'inhalte.js'))[x.id]).map((x) => x.id);

async function bogen(arg) {
  // Ohne Angabe jeder Stil mit einem anderen Produkt und in einer anderen Fassung
  const stile = arg.length ? arg : req(path.join(app, 'stile', 'menue.js')).kann, da = [];
  for (const [i, a] of stile.entries()) {
    const [stil, wunsch] = a.split(':'), id = Number(wunsch) || angebot[i % angebot.length], f = await meister(`bild-${stil}`, { stil, produkte: [id], folge: { stil: 1 + i % 5, produkt: 1 + i % 7 }, nurBilder: [0, .5, 1.6, 3.4, 6, 9, 12, -.4] });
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

/** Öffnet die App und bringt alles mit, um sie zu bedienen. Der Ordner bleibt vom vorigen Mal, wenn frisch false ist. */
async function oeffne(name, frisch = true) {
  const daten = path.join(ziel, name), tor = 9333;
  if (frisch) fs.rmSync(daten, { recursive: true, force: true });
  fs.mkdirSync(daten, { recursive: true });
  const k = spawn(programm, [...(win ? [] : [wurzel]), ...schalter.split(' ').filter(Boolean), `--remote-debugging-port=${tor}`], { stdio: 'ignore', env: { ...umgebung, MAIOS_ORDNER: daten, MAIOS_TEST: '1' } });
  let seite;
  for (let i = 0; i < 100 && !seite; i++) { await warte(500); seite = await fetch(`http://127.0.0.1:${tor}/json`).then((r) => r.json()).then((l) => l.find((s) => s.url.startsWith('maios://app'))).catch(() => null); }
  if (!seite) { k.kill(); throw new Error('Die App geht nicht auf.'); }
  const draht = new WebSocket(seite.webSocketDebuggerUrl), offen = new Map();
  await new Promise((ja, nein) => { draht.onopen = ja; draht.onerror = nein; });
  let nr = 0;
  draht.onmessage = (e) => { const m = JSON.parse(e.data); if (offen.has(m.id)) { offen.get(m.id)(m); offen.delete(m.id); } };
  const ruf = (method, params = {}) => new Promise((ja) => { offen.set(++nr, ja); draht.send(JSON.stringify({ id: nr, method, params })); });
  const js = async (t) => { const r = (await ruf('Runtime.evaluate', { expression: t, awaitPromise: true, returnByValue: true })).result; if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || t); return r.result.value; };
  const bis = async (was, t, ms) => { for (const ab = Date.now(); ;) { const da = await js(t); if (da) return da; if (Date.now() - ab > ms) throw new Error(`Die App braucht zu lange: ${was}`); await warte(300); } };
  /** Tippt auf das erste Element, das passt, oder auf den Knopf mit dieser Aufschrift. */
  const tippe = async (was, text) => { if (!await js(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(was)})].find((x) => ${JSON.stringify(text ?? null)} === null || x.textContent.trim() === ${JSON.stringify(text ?? '')}); if (e) e.click(); return !!e; })()`)) throw new Error(`In der App fehlt ${text ? `„${text}“ in ` : ''}${was}`); await warte(400); };
  const schreib = (was, text) => js(`(() => { const e = document.querySelector(${JSON.stringify(was)}); e.focus(); e.value = ${JSON.stringify(text)}; e.dispatchEvent(new Event('input', { bubbles: true })); e.blur(); })()`);
  const foto = async (n) => fs.writeFileSync(path.join(ziel, `${name}-${n}.jpg`), Buffer.from((await ruf('Page.captureScreenshot', { format: 'jpeg', quality: 80 })).result.data, 'base64'));
  await bis('Menü', 'document.body.hasAttribute("data-bereit")', 60000);
  const anzeige = await js('devicePixelRatio * 100'), soll = Number(process.env.ANZEIGE || anzeige);
  console.log(`App offen, Anzeige ${anzeige} %, Fenster ${await js('innerWidth + "x" + innerHeight')}`);
  if (anzeige !== soll) { k.kill(); throw new Error(`Die Anzeige sollte auf ${soll} % stehen, so prüft der Lauf nichts.`); }
  return {
    daten, js, bis, tippe, schreib, foto,
    /** Stil antippen, Produkt dazu wählen und „Anpassen“ öffnen, bis die Vorschau läuft. */
    async passeAn(stil, id) {
      if (!await js(`!!document.querySelector('.waehle[data-id="${stil}"]')`)) await tippe('#teile [data-neu="1"]');
      await tippe(`.waehle[data-id="${stil}"]`);
      await tippe(`dialog[open] .kachel[data-id="${id}"]`);
      await tippe(`#gewaehlt li[data-id="${stil}"] .anpassen`);
      await bis('Vorschau', '!!document.querySelector("dialog.anpassen iframe.vorn")', 90000);
      await warte(1500);
    },
    texte: async () => Object.fromEntries(await js('[...document.querySelectorAll("dialog.anpassen .texte textarea")].map((t) => [t.id.slice(5), t.value.replace(/\\s+/g, " ")])')),
    async schliesse() { js('window.close()').catch(() => {}); for (let i = 0; i < 40 && k.exitCode === null; i++) await warte(250); if (k.exitCode === null) { k.kill(); throw new Error('Die App geht nicht zu.'); } },
    brich: () => k.kill()
  };
}

/** Produkt wählen, anpassen, Video machen und dasselbe „noch einmal anders“. */
async function bediene([a]) {
  const [stil, id] = a.split(':'), app = await oeffne('app'), { js, bis, tippe, schreib, foto } = app;
  try {
    await js('(() => { const s = document.getElementById("stimme"); s.value = "frau"; s.dispatchEvent(new Event("change")); })()');
    await app.passeAn(stil, id);
    await foto('1-anpassen');
    await schreib('.prompt textarea', 'in Blau');
    await tippe('.prompt .zeile button', 'Umsetzen');
    const antwort = await bis('Wunsch', 'document.querySelector(".antwort").textContent', 20000);
    if (!antwort.includes('Farbe Blau')) throw new Error(`„in Blau“ kommt nicht an: ${antwort}`);
    await schreib('#text-haken', 'Das hier\nhabe ich geschrieben.');
    await warte(3000);
    await foto('2-eigener-text');
    const ab = Date.now(), fertig = async (n) => {
      await bis('Video', 'document.querySelector("#blatt .film video, #blatt [role=alert]") && !document.querySelector("#blatt .schritte")', 25 * 60000);
      await warte(2000);
      await foto(n);
      const fehler = await js('document.querySelector("#blatt [role=alert]")?.textContent');
      if (fehler) throw new Error(`Die App meldet: ${fehler}`);
      return js('(() => { const v = document.querySelector("#blatt .film video"); return `${v.videoWidth}x${v.videoHeight}, ${v.duration.toFixed(1)} s`; })()');
    };
    await tippe('dialog.anpassen .fuss .haupt');
    await warte(20000);
    await foto('3-rechnet');
    const eins = await fertig('4-fertig'), nach = Math.round((Date.now() - ab) / 1000);
    await tippe('#blatt .fuss button', 'Noch einmal anders');
    const zwei = await fertig('5-anders'), sammlung = JSON.parse(fs.readFileSync(path.join(app.daten, 'daten', 'sammlung.json'), 'utf8'));
    sammlung.forEach((e, i) => fs.copyFileSync(e.datei, path.join(ziel, `app-${stil}-${sammlung.length - i}.mp4`)));
    const [neu, alt] = sammlung;
    if (sammlung.length !== 2 || !alt.beitrag.text.includes('habe ich geschrieben') || neu.beitrag.text.includes('habe ich geschrieben') || JSON.stringify(neu.folge) === JSON.stringify(alt.folge)) throw new Error(`Zweimal dasselbe Video oder der eigene Text fehlt: ${JSON.stringify(sammlung.map((e) => [e.folge, e.beitrag.text.slice(0, 120)]))}`);
    console.log(`✅ App: ${stil} mit Produkt ${id} nach ${nach} s (${eins}), noch einmal anders (${zwei})\n   ${sammlung.map((e) => `Fassung ${e.folge.stil}: ${e.beitrag.text.split('\n').filter(Boolean).slice(1, 3).join(' ')} | Prüfung ${e.pruefung.every((p) => p.ok) ? 'gut' : JSON.stringify(e.pruefung.filter((p) => !p.ok))}`).join('\n   ')}`);
    await app.schliesse();
  } finally { app.brich(); }
}

/** Was unter Windows im Schreiber (kern/schreiber.js) geladen ist, Dateipfade. Leer, wenn keiner läuft. */
const imSchreiber = () => execFileSync('powershell', ['-NoProfile', '-Command', "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*schreiber.js*' -and $_.Name -notlike 'powershell*' } | ForEach-Object { (Get-Process -Id $_.ProcessId).Modules.FileName }"]).toString().split(/\r?\n/).filter(Boolean);

/** Lädt den Texthelfer in der App und lässt ihn zweimal schreiben, danach noch einmal nach einem Neustart. */
async function texthelfer([a, wunsch]) {
  const [stil, id] = a.split(':'), sek = (t) => `${((Date.now() - t) / 1000).toFixed(0)} s`;
  let app = await oeffne('texthelfer');
  const schreibt = async (n) => {
    const vorher = await app.texte(), ab = Date.now();
    await app.bis('Schreiben', 'document.querySelector(".prompt .zeile button").textContent === "Anhalten"', 20000);
    await app.bis('Texte', 'document.querySelector(".prompt .zeile button").textContent === "Umsetzen"', 15 * 60000);
    const dauer = sek(ab), nachher = await app.texte(), neu = Object.keys(nachher).filter((k) => nachher[k] !== vorher[k]);
    await warte(1500);
    await app.foto(n);
    if (!neu.length) throw new Error(`Keine neuen Texte: ${await app.js('document.querySelector(".antwort").textContent')}`);
    console.log(`✅ ${n}: ${dauer}, Idee: ${await app.js('document.querySelector(".idee").lastChild.textContent')}\n   ${neu.map((k) => `${k}: ${nachher[k]}`).join('\n   ')}`);
  };
  try {
    await app.passeAn(stil, id);
    await app.schreib('.prompt textarea', wunsch);
    await app.tippe('.prompt .zeile button', 'Umsetzen');
    const ab = Date.now();
    await app.tippe('.prompt .helfer button', 'Texthelfer laden');
    await warte(6000);
    await app.foto('1-laedt');
    await app.bis('Laden', 'document.querySelector(".prompt .helfer").hidden || !/geladen/.test(document.querySelector(".prompt .helfer").textContent)', 30 * 60000);
    const kasten = await app.js('document.querySelector(".prompt .helfer").textContent');
    if (/Weiterladen|Texthelfer laden/.test(kasten)) throw new Error(`Der Texthelfer lädt nicht: ${kasten}`);
    console.log(`Modell geladen nach ${sek(ab)}`);
    await schreibt('2-erster-wunsch');
    await app.tippe('dialog.anpassen button', 'Neu schreiben');
    await schreibt('3-neu-geschrieben');
    if (win) {
      const da = imSchreiber(), eigene = da.filter((d) => /(llama|ggml|msvcp140|vcruntime140)/i.test(path.basename(d))), fremd = eigene.filter((d) => !d.toLowerCase().startsWith(bau.toLowerCase()));
      console.log(`Im Schreiber geladen:\n   ${eigene.join('\n   ')}`);
      if (!eigene.some((d) => /msvcp140/i.test(d)) || fremd.length) throw new Error(`Ein Baustein kommt nicht aus dem Paket: ${fremd.join(', ') || 'msvcp140 fehlt'}`);
    }
    await app.schliesse();
    await warte(3000);
    if (win && imSchreiber().length) throw new Error('Der Schreiber läuft nach dem Schließen weiter.');
    app = await oeffne('texthelfer', false);
    await app.passeAn(stil, id);
    await app.schreib('.prompt textarea', wunsch);
    await app.tippe('.prompt .zeile button', 'Umsetzen');
    await schreibt('4-nach-neustart');
    await app.schliesse();
  } finally { app.brich(); }
}

const [was, ...arg] = process.argv.slice(2), tu = { filme, bogen, app: bediene, texthelfer }[was];
if (!tu) throw new Error('filme, bogen, app oder texthelfer?');
await tu(arg);
