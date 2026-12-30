// Probelauf mit dem fertigen Setup auf einem echten Windows: einrichten, bedienen, ansehen, so wie es ein Mensch täte.
//   node werkzeug/windows/probelauf.mjs programm     Doppelklick aufs Setup, Update bei offener App, neuesten Stand holen, ganzer Auftrag, Vorschau, Git, deinstallieren
//   node werkzeug/windows/probelauf.mjs laptop       Gemma laden (4,2 GB), ohne Internet fragen und ändern lassen
//   node werkzeug/windows/probelauf.mjs vscode       echtes VS Code holen, Erweiterung über die App einbauen, Auftrag, Vorschau, Chat
//   node werkzeug/windows/probelauf.mjs schutz       der Shop liegt in „Dokumente“, und Windows lässt dort nichts ändern: umziehen, holen, Auftrag.
//                                                    Vorher einmal mit „vorschutz“ aufrufen, dann den Überwachten Ordnerzugriff einschalten.
//   node werkzeug/windows/probelauf.mjs bilder <protokoll.txt>   Bilder aus dem Protokoll eines Laufs holen
// Bei jedem Push macht das .github/workflows/maios-werkstatt.yml auf einem Windows mit 150 % Anzeigegröße. Statt eines echten
// Cloud-Modells antwortet dort eins aus Pappe (test/hilfe.js), Schlüssel braucht der Lauf also nicht.
// Unter Linux laufen „programm“ und „laptop“ ohne das Setup mit Electron aus node_modules, zum schnellen Ausprobieren.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const req = createRequire(import.meta.url), wurzel = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), ziel = path.join(wurzel, 'bau', 'probe'), win = process.platform === 'win32';
const NAME = 'Maios Werkstatt', SETUP = path.join(wurzel, 'bau', 'Maios-Werkstatt-Setup.exe'), ORT = path.join(process.env.LOCALAPPDATA || '', 'Programs', NAME), DATEN = win ? path.join(process.env.APPDATA, NAME) : path.join(ziel, 'daten');
const programm = win ? path.join(ORT, `${NAME}.exe`) : req('electron'), vorne = win ? [] : ['--no-sandbox', wurzel];
const PROJEKT = path.resolve(process.env.PROBE_PROJEKT || path.join(os.homedir(), 'Documents', 'vscode', 'Maios')), FASSUNG = req('../../package.json').version;

const warte = (ms) => new Promise((ja) => { setTimeout(ja, ms); });
const start = Date.now(), sag = (t) => console.log(`${String(Math.round((Date.now() - start) / 1000)).padStart(4)} s  ${t}`);
const sek = (ab) => `${((Date.now() - ab) / 1000).toFixed(1).replace('.', ',')} s`;
function stimmt(was, gut, dazu = '') { sag(`${gut ? '✅' : '❌'} ${was}${dazu ? `: ${dazu}` : ''}`); if (!gut) process.exitCode = 1; return gut; }
async function bis(was, f, ms = 30000) { for (const ab = Date.now(); ;) { const da = await f(); if (da) return da; if (Date.now() - ab > ms) throw new Error(`Dauert zu lange: ${was}`); await warte(300); } }
const ps = (befehl) => execFileSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', befehl], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();
const git = (...a) => execFileSync('git', a, { cwd: PROJEKT, encoding: 'utf8' }).trim();

// ── Bilder ───────────────────────────────────────────────────────────────
// Im Protokoll stehen sie als Text, damit man sie auch dort ansehen kann, wo sich die Artefakte des Laufs nicht laden lassen.
function lege(name, puffer) {
  fs.mkdirSync(ziel, { recursive: true }); fs.writeFileSync(path.join(ziel, `${name}.jpg`), puffer);
  if (process.env.GITHUB_ACTIONS) for (const [i, t] of puffer.toString('base64').match(/.{1,30000}/g).entries()) console.log(`@@bild ${name} ${i} ${t}`);
}
function hole(protokoll) {
  const l = new Map(); for (const [, name, nr, t] of fs.readFileSync(protokoll, 'utf8').matchAll(/@@bild (\S+) (\d+) (\S+)/g)) { if (nr === '0') l.set(name, ''); l.set(name, l.get(name) + t); }
  fs.mkdirSync(ziel, { recursive: true }); for (const [n, t] of l) fs.writeFileSync(path.join(ziel, `${n}.jpg`), Buffer.from(t, 'base64')); console.log(`${l.size} Bilder in ${ziel}: ${[...l.keys()].join(', ')}`);
}
// Der ganze Bildschirm, so wie man ihn sieht, mit Fensterrahmen und Taskleiste
function bildschirm(name) {
  if (!win) return; const d = path.join(os.tmpdir(), 'bildschirm.jpg');
  ps(`Add-Type -AssemblyName System.Windows.Forms,System.Drawing; Add-Type -Namespace M -Name D -MemberDefinition '[DllImport("user32.dll")] public static extern bool SetProcessDPIAware();'; [void][M.D]::SetProcessDPIAware(); $b=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $i=New-Object System.Drawing.Bitmap $b.Width,$b.Height; $g=[System.Drawing.Graphics]::FromImage($i); $g.CopyFromScreen(0,0,0,0,$i.Size); $c=[System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq 'image/jpeg'; $p=New-Object System.Drawing.Imaging.EncoderParameters 1; $p.Param[0]=New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality),([long]72); $i.Save('${d}',$c,$p)`);
  lege(name, fs.readFileSync(d));
}

// ── Programme ────────────────────────────────────────────────────────────
const zuende = (k, ms) => new Promise((ja, nein) => { const u = setTimeout(() => { k.kill(); nein(new Error(`${path.basename(k.spawnfile)} wird nicht fertig`)); }, ms); k.once('error', nein); k.once('exit', (c) => { clearTimeout(u); ja(c); }); });
// Titel der offenen Fenster der App, leer heißt: läuft höchstens im Hintergrund
const fenster = () => ps(`Get-Process '${NAME}' -ErrorAction SilentlyContinue | Where-Object MainWindowTitle | ForEach-Object MainWindowTitle`).split(/\r?\n/).filter(Boolean);
const laeuft = (n = NAME) => Number(ps(`@(Get-Process '${n}' -ErrorAction SilentlyContinue).Count`));

async function richteEin(still = true) {
  if (!win) return; const ab = Date.now(), ende = zuende(spawn(SETUP, still ? ['/S'] : [], { stdio: 'ignore' }), 300000);
  if (!still) { await warte(1200); bildschirm('1-setup'); }
  const code = await ende;
  if (!stimmt(`Setup ${still ? 'still' : 'mit Doppelklick'}`, code === 0 && fs.existsSync(programm), `Ende mit ${code} nach ${sek(ab)}`)) throw new Error('Ohne Programm geht es nicht weiter.');
}

// Verbindet sich mit einem Programm auf Chromium, das mit --remote-debugging-port gestartet ist.
async function draht(port) {
  const { chromium } = req('playwright-core');
  return bis('Verbindung zum Fenster', () => chromium.connectOverCDP(`http://127.0.0.1:${port}`, { timeout: 5000 }).catch(() => null), 90000);
}

// erst: worauf nach dem Start noch zu warten ist, bevor es ans Fenster geht
async function oeffne(umgebung = {}, erst = null) {
  const k = spawn(programm, [...vorne, '--remote-debugging-port=9333'], { stdio: 'ignore', env: { ...process.env, ...(win ? {} : { WERKSTATT_ORDNER: DATEN, WERKSTATT_PROJEKT: PROJEKT, WERKSTATT_TEST: '1' }), ...umgebung } }); await erst; const b = await draht(9333);
  const s = await bis('Fenster der App', () => b.contexts().flatMap((c) => c.pages()).find((x) => x.url().startsWith('werkstatt://app')), 30000), fehler = [];
  s.setDefaultTimeout(30000); s.on('pageerror', (e) => fehler.push(e.message)); s.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text().slice(0, 300)); });
  await s.waitForSelector('.rahmen .zettel');
  return {
    s, fehler, foto: async (n) => { await warte(400); lege(n, await s.screenshot({ type: 'jpeg', quality: 72, scale: 'device' })); },
    rufe: (n, a) => s.evaluate(async ([x, y]) => { const r = await window.werkstatt.rufe(x, y); if (!r.ok) throw new Error(r.fehler); return r.wert; }, [n, a]),
    // Das Modell aus Pappe eintragen, wie man eine eigene Adresse einträgt
    async trage(basis) {
      await s.click('.leiste-fuss button:has-text("Modelle")'); await s.click('.anbieter:has-text("Eigene Adresse") .knopf-rand'); await s.fill('.schluesselfeld input[type=url]', basis); await s.fill('.schluesselfeld input[type=password]', 'x'); await s.click('.schluesselfeld .knopf-tinte');
      await s.waitForSelector('.anbieter.ist-ok:has-text("Eigene Adresse")'); await s.click('.neu-knopf');
    },
    async gib(text) { await s.fill('.zettel textarea', text); await s.press('.zettel textarea', 'Enter'); await s.waitForSelector('.auftrag-kopf'); },
    // Wartet, bis der Auftrag fertig ist, und gibt zurück, was dasteht.
    async fertig(ms = 60000) { await s.waitForSelector('.antwort:last-of-type .schluss-zeile', { timeout: ms }); await warte(500); return (await s.innerText('.antwort:last-of-type')).replace(/\n+/g, ' | '); },
    async schliesse() { const ab = Date.now(); s.evaluate(() => window.close()).catch(() => {}); const c = await zuende(k, 20000); stimmt('App schließt sauber', c === 0, `${sek(ab)}`); },
    brich: () => { if (k.exitCode === null) k.kill(); }
  };
}

// Ein Modell aus Pappe, das einen Auftrag von vorn bis hinten durchspielt.
async function pappe() {
  const bilder = [], { falschesModell } = req('../../test/hilfe.js');
  const m = await falschesModell((a) => {
    const l = a.messages, frage = JSON.stringify(l.filter((x) => x.role === 'user')), n = l.filter((x) => x.role === 'tool').length;
    for (const t of l.flatMap((x) => (Array.isArray(x.content) ? x.content : []))) if (t.image_url && !bilder.includes(t.image_url.url)) bilder.push(t.image_url.url);
    if (/Commit-Nachricht/.test(JSON.stringify(l))) return { text: 'Preise auf den Karten sind größer' };
    // Zuerst der Würfel: Bei ihm liegt der fertige Zettel schon im Ordner und steht darum mit in der Frage.
    if (/Würfel/.test(frage)) return n === 0 ? { aufrufe: [{ name: 'write_file', args: { path: 'wuerfel.html', content: WUERFEL } }] } : { text: 'Dein Würfel ist da.' };
    // Der Zettel passt erst nicht aufs Handy. Das merkt die Werkstatt selbst, dann wird er gerichtet.
    if (/Einkaufszettel/.test(frage)) return n === 0 ? { aufrufe: [{ name: 'write_file', args: { path: 'index.html', content: ZETTEL } }] } : /The app checked your change/.test(frage) && n === 1 ? { aufrufe: [{ name: 'edit_file', args: { path: 'index.html', old_text: 'width: 460px', new_text: 'width: 100%' } }] } : { text: 'Dein Einkaufszettel ist fertig und passt aufs Handy.' };
    if (!/Preise auf den Karten/.test(frage)) return { text: 'Hallo Nevio, die Werkstatt ist da.' };
    if (/Wo steht das/.test(frage)) return { text: 'Das Aussehen der Preise steht in marke.css.' };
    return [
      { denken: 'Ich suche die Stelle.', aufrufe: [{ name: 'search', args: { query: '.m-preis' } }] },
      { text: 'Die Preise stehen in der gemeinsamen Datei für das Aussehen.', aufrufe: [{ name: 'edit_file', args: { path: 'marke.css', old_text: '.m-preis { font-weight', new_text: '.m-preis { font-size: 1.2em; font-weight' } }] },
      { aufrufe: [{ name: 'look_at_page', args: { page: '/', device: 'mobile', selector: '.m-karte' } }] }, { aufrufe: [{ name: 'look_at_page', args: { page: '/', device: 'desktop' } }] },
      { aufrufe: [{ name: 'run_command', args: { command: 'node -v && echo Größe' } }] },
      { aufrufe: [{ name: 'edit_file', args: { path: 'infos/agb.html', old_text: '<h1 class="m-seitentitel">', new_text: '<h1 class="m-seitentitel" id="agb">' } }] }
    ][n] || { text: 'Die Preise auf den Karten sind jetzt etwas größer, am Handy und am Computer. Die Karten bleiben gleich hoch.' };
  }, { modelle: [{ id: 'gemini-3.5-flash', context_length: 1048576 }] }); // so groß wie das echte: Der Chat von VS Code braucht 44.000 Token je Frage
  return { ...m, bilder };
}
const AUFTRAG = 'Mach die Preise auf den Karten größer.';
const ZETTEL = '<!DOCTYPE html>\n<html lang="de">\n<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Einkaufszettel</title>\n<style>\nbody { margin: 16px; font: 16px system-ui; }\n.neu { display: flex; width: 460px; gap: 8px; }\ninput { flex: 1; min-width: 0; padding: 12px; }\n</style></head>\n<body>\n<h1>Einkaufszettel</h1>\n<div class="neu"><input aria-label="Neu"><button>Hinzufügen</button></div>\n<ul><li>Milch</li></ul>\n</body>\n</html>\n';
const WUERFEL = '<!DOCTYPE html>\n<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Würfel</title></head>\n<body><div style="width: 150px; height: 150px; margin: 80px auto; border-radius: 24px; background: #fff; box-shadow: 0 8px 30px #0003"></div></body></html>\n';
// Was die Werkstatt nach dem Auftrag selbst nachgesehen hat: „Startseite am Handy: in Ordnung | …“. Ins Protokoll kommt, welcher Schritt wie lange gedauert hat.
const geprueft = async (s) => {
  const l = await s.$$eval('.antwort:last-of-type .schritt', (x) => x.map((y) => ({ text: `${y.classList.contains('ist-ok') ? '' : 'WARNUNG '}${y.querySelector('.schritt-zeile').innerText.replace(/\s+/g, ' ').trim()}`, dauer: y.querySelector('.schritt-kurz').title, pruefen: y.classList.contains('art-pruefen') })));
  sag(`Dauer je Schritt: ${l.map((x) => `${x.text.slice(0, 40)} (${x.dauer || 'unter 1 s'})`).join(' | ')}`); return l.filter((x) => x.pruefen).map((x) => x.text).join(' | ');
};
const erlaube = async (s, was) => { await s.click(`.rueckfrage:has-text("${was}") .knopf-los`, { timeout: 90000 }); await s.waitForSelector(`.rueckfrage:has-text("${was}")`, { state: 'detached' }); };
// GitHub im Kleinen: Der Ordner bekommt eine Gegenstelle, und dort liegt schon etwas Neueres.
function neueresAufGithub() {
  const [oben, dort] = ['maios-oben.git', 'maios-dort'].map((n) => path.join(os.tmpdir(), n)), g = (...a) => execFileSync('git', a, { cwd: dort, stdio: ['ignore', 'ignore', 'inherit'] }), schreib = (n, t) => fs.writeFileSync(path.join(dort, n), t);
  for (const o of [oben, dort]) fs.rmSync(o, { recursive: true, force: true });
  execFileSync('git', ['clone', '-q', '--bare', PROJEKT, oben]); execFileSync('git', ['clone', '-q', '-b', 'rebrand', oben, dort]); g('config', 'user.name', 'Dort'); g('config', 'user.email', 'dort@example.invalid');
  for (const n of ['server.js', ...fs.readdirSync(path.join(dort, 'produkte')).filter((x) => x.endsWith('.html')).map((x) => `produkte/${x}`)]) fs.appendFileSync(path.join(dort, n), '\n');
  schreib('produkt bilder/Größe [neu].txt', 'neu\n'); fs.rmSync(path.join(dort, 'robots.txt')); g('add', '-A'); g('commit', '-qm', 'Neues von dort'); g('push', '-q');
  git('remote', 'set-url', 'origin', oben); git('update-ref', 'refs/remotes/origin/rebrand', 'HEAD'); git('branch', '-q', '-u', 'origin/rebrand');
  return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dort, encoding: 'utf8' }).trim();
}
const breite = (url) => { const b = Buffer.from(url.split(',')[1], 'base64'); for (let i = 2; i < b.length;) { const art = b[i + 1], n = b.readUInt16BE(i + 2); if (art >= 0xc0 && art <= 0xc2) return `${b.readUInt16BE(i + 7)}x${b.readUInt16BE(i + 5)}`; i += 2 + n; } return '?'; };

// ── Teil 1: das Programm ─────────────────────────────────────────────────
async function teilProgramm() {
  if (win) {
    await richteEin(false);
    await bis('Fenster nach dem Einrichten', () => fenster().length, 60000); await warte(8000); bildschirm('2-erster-start');
    const e = JSON.parse(fs.readFileSync(path.join(DATEN, 'einstellungen.json'), 'utf8'));
    stimmt('Projektordner von selbst gefunden', e.projekt === PROJEKT, e.projekt);
    stimmt('Verknüpfungen', [path.join(os.homedir(), 'Desktop'), path.join(process.env.APPDATA, 'Microsoft', 'Windows', 'Start Menu', 'Programs')].every((o) => fs.existsSync(path.join(o, `${NAME}.lnk`))));
    await richteEin(); stimmt('Setup hat die offene App vorher geschlossen', !laeuft());
  } else fs.rmSync(DATEN, { recursive: true, force: true });

  const neuester = neueresAufGithub(), m = await pappe(); let app = await oeffne(); const { s } = app;
  try {
    const [anzeige, b, h] = await s.evaluate(() => [Math.round(devicePixelRatio * 100), innerWidth, innerHeight]); stimmt('Anzeigegröße', !process.env.ANZEIGE || anzeige === Number(process.env.ANZEIGE), `${anzeige} %, Fenster ${b}x${h}`);
    await app.trage(m.basis); await app.foto('3-start');
    await s.click('.tl-rechts button:last-child'); await s.waitForSelector('.vorschau iframe', { timeout: 60000 });
    const shop = await bis('Shop in der Vorschau', () => s.frames().find((f) => /^http:\/\/127\.0\.0\.1:/.test(f.url())), 20000); await shop.waitForSelector('.m-karte', { timeout: 30000 }); await warte(2500); await app.foto('4-vorschau');
    stimmt('Vorschau mit dem Server des Shops', (await app.rufe('stand')).vorschau.art === 'server');

    // Neuesten Stand holen, während die Vorschau läuft. Was nur hier liegt, bleibt.
    fs.writeFileSync(path.join(PROJEKT, 'nur hier.txt'), 'x'); await s.waitForSelector('.neuer-stand'); await app.foto('4-neuer-stand'); const holAb = Date.now(); await s.click('.neuer-stand .knopf-rand'); await s.waitForSelector('.neuer-stand', { state: 'detached', timeout: 120000 });
    const steht = (n) => fs.existsSync(path.join(PROJEKT, n)); stimmt('Neuester Stand geholt', git('rev-parse', 'HEAD') === neuester && steht('produkt bilder/Größe [neu].txt') && !steht('robots.txt') && git('status', '--porcelain') === '?? "nur hier.txt"', `${sek(holAb)}, ${(await s.innerText('.meldung')).trim()}`);
    fs.rmSync(path.join(PROJEKT, 'nur hier.txt')); await bis('Vorschau danach', async () => (await app.rufe('stand')).vorschau.laeuft, 30000);

    const vorher = fs.readFileSync(path.join(PROJEKT, 'marke.css')), agb = fs.readFileSync(path.join(PROJEKT, 'infos', 'agb.html')), ab = Date.now();
    await app.gib(AUFTRAG); await erlaube(s, 'node -v'); await s.waitForSelector('.rueckfrage:has-text("agb.html")'); await app.foto('5-rueckfrage'); bildschirm('5-bildschirm'); await erlaube(s, 'agb.html');
    const t = await app.fertig(); await app.foto('6-fertig'); sag(`Auftrag nach ${sek(ab)}: ${t.slice(0, 700)}`);
    stimmt('Dateien geändert', fs.readFileSync(path.join(PROJEKT, 'marke.css'), 'utf8').includes('.m-preis { font-size: 1.2em; font-weight') && fs.readFileSync(path.join(PROJEKT, 'infos', 'agb.html'), 'utf8').includes('id="agb"'));
    const selbst = await geprueft(s); stimmt('Danach selbst nachgesehen', /Startseite am Handy in Ordnung/.test(selbst) && /agb\.html am Handy in Ordnung/.test(selbst) && /Prüfungen des Shops \d+ in Ordnung/.test(selbst) && !/WARNUNG/.test(selbst), selbst);
    stimmt('Bilder für das Modell', m.bilder.length === 2 && breite(m.bilder[0]) === '390x844' && breite(m.bilder[1]) === '1280x800', m.bilder.map(breite).join(', '));
    m.bilder.forEach((x, i) => lege(`7-modell-sieht-${i + 1}`, Buffer.from(x.split(',')[1], 'base64')));
    const befehl = m.gesehen.at(-1).messages.filter((x) => x.role === 'tool').map((x) => String(x.content)).find((x) => /v\d+\.\d+/.test(x)) || ''; stimmt('Befehl mit Umlaut', /v\d+\.\d+[\s\S]*Größe/.test(befehl), befehl.replace(/\s+/g, ' ').slice(0, 120));

    // In Git speichern
    await s.click('button:has-text("In Git speichern")'); await s.waitForSelector('.git-liste'); await s.click('.git-speichern .knopf-rand'); await bis('Vorschlag', () => s.inputValue('.git-speichern input[type=text]')); await app.foto('8-git');
    await s.click('.git-speichern > .knopf-tinte'); await s.waitForSelector('.meldung:has-text("Gespeichert")'); const drin = git('show', '--name-only', '--format=%s').split(/\n+/); stimmt('Commit nur mit den Dateien des Auftrags', drin.join() === 'Preise auf den Karten sind größer,infos/agb.html,marke.css', drin.join(', '));

    await s.click('.schluss button:has-text("Zurücknehmen")'); await s.click('button:has-text("Wirklich zurücknehmen?")');
    await bis('Zurücknehmen', () => fs.readFileSync(path.join(PROJEKT, 'marke.css')).equals(vorher), 8000); stimmt('Zurückgenommen, Byte für Byte', fs.readFileSync(path.join(PROJEKT, 'infos', 'agb.html')).equals(agb)); await s.waitForSelector('.datei-zeile.ist-weg');
    // Auch nach einer Frage steht es an der Karte, und Wiederherstellen geht noch.
    await app.gib('Wo steht das?'); await s.waitForSelector('.antwort:last-of-type:has-text("Das Aussehen der Preise steht")'); await app.fertig(); stimmt('Nach einer Frage steht weiter „zurückgenommen“ da', await s.locator('.datei-zeile.ist-weg').count() === 2); await app.foto('9-zurueckgenommen');
    await s.click('.schluss button:has-text("Wiederherstellen")'); await bis('Wiederherstellen', () => !fs.readFileSync(path.join(PROJEKT, 'marke.css')).equals(vorher), 8000); await s.waitForSelector('.datei-zeile.ist-weg', { state: 'detached' }); stimmt('Wiederhergestellt', !git('status', '--porcelain').includes('marke.css'));

    // Etwas Neues außerhalb des Shops: Der erste Entwurf ragt am Handy über den Rand.
    const zettel = path.join(os.homedir(), 'Projekte', 'Probe Zettel'); fs.rmSync(zettel, { recursive: true, force: true });
    await s.click('.projekt-wahl > button'); await s.click('.klappe .wahl:has-text("Neues Projekt")'); await s.fill('#projekt-name', 'Probe Zettel'); await s.press('#projekt-name', 'Enter'); await bis('Neues Projekt', async () => (await app.rufe('stand')).projekt.ordner === zettel);
    await app.gib('Bau mir einen Einkaufszettel fürs Handy.'); await app.fertig(); const gerichtet = await geprueft(s); await app.foto('10-selbst-gerichtet');
    stimmt('Zu breite Seite selbst gemerkt und gerichtet', /^WARNUNG Prüfen Startseite am Handy .*ragt \d+ px über den Rand \| Prüfen Startseite am Handy in Ordnung$/.test(gerichtet) && fs.readFileSync(path.join(zettel, 'index.html'), 'utf8') === ZETTEL.replace('460px', '100%'), gerichtet);
    const hinweis = m.gesehen.at(-1).messages.map((x) => String(x.content)).find((t) => t.startsWith('The app checked')) || ''; stimmt('Das Modell bekam eine Lösung, die schon ausprobiert war', hinweis.includes('Tested on this page: "max-width: 100%" on div.neu fixes it. Its rule is ".neu" in /index.html.'), hinweis.slice(0, 420));

    // Gemmas Würfel hatte nur farbige Flächen und Punkte. Das galt einmal als leere Seite.
    await s.click('.neu-knopf'); await app.gib('Bau mir einen Würfel ohne Text.'); await app.fertig(); const wuerfel = await geprueft(s); stimmt('Eine Seite ohne Text gilt nicht als leer', wuerfel === 'Prüfen wuerfel.html am Handy in Ordnung', wuerfel);

    await app.rufe('einstellung', { name: 'farben', wert: 'dunkel' }); await warte(900); bildschirm('11-dunkel');
    stimmt('Keine Fehler in der Oberfläche', !app.fehler.length, app.fehler.slice(0, 4).join(' | ')); await app.schliesse();

    // Nevio schob am 29.12. „vscode“ mit dem Shop darin aus „Dokumente“ nach „Projekte“. Liegt der Ordner beim nächsten Start nicht mehr da, fragt die App.
    fs.rmSync(`${zettel} 2`, { recursive: true, force: true }); fs.renameSync(zettel, `${zettel} 2`); app = await oeffne(); const frage = (await app.s.innerText('.hinweis-kasten p')).trim(); await app.foto('12-verschoben');
    await app.s.$$eval('.hinweis-kasten button', (l, o) => l.find((k) => k.title === o).click(), PROJEKT); await bis('Gewählter Ordner', async () => ((await app.rufe('stand')).projekt || {}).ordner === PROJEKT, 8000);
    stimmt('Verschobener Ordner: Die App fragt, wo er liegt, und öffnet den gewählten', frage.startsWith('„Probe Zettel“ liegt nicht mehr da') && !(await app.s.$('.hinweis-kasten')), frage); await app.schliesse();
  } catch (e) { await app.foto('abbruch').catch(() => {}); bildschirm('abbruch-bildschirm'); throw e; } finally { app.brich(); await m.zu(); }

  if (win) {
    stimmt('Nichts läuft weiter', !laeuft() && !laeuft('llama-server'));
    spawn(path.join(ORT, 'Deinstallieren.exe'), ['/S'], { stdio: 'ignore' }); await bis('Deinstallieren', () => !fs.existsSync(ORT), 90000).catch(() => {});
    stimmt('Deinstalliert, Aufträge bleiben', !fs.existsSync(ORT) && !fs.existsSync(path.join(DATEN, 'verbindung.json')) && fs.existsSync(path.join(DATEN, 'auftraege.json')) && !fs.existsSync(path.join(os.homedir(), 'Desktop', `${NAME}.lnk`)));
  }
}

// ── Teil 2: ein Modell auf dem Laptop ────────────────────────────────────
async function teilLaptop() {
  await richteEin(); const app = await oeffne(), { s } = app;
  const antwort = async (was, ms) => { const ab = Date.now(), t = await app.fertig(ms); sag(`${was} nach ${sek(ab)}: ${t.slice(0, 1500)}`); return t; };
  try {
    await s.click('.leiste-fuss button:has-text("Modelle")'); const m = s.locator('.laptop-modell', { hasText: 'Gemma 4 E4B' }), ab = Date.now();
    if (await m.locator('.laptop-da').count() === 0) { await m.getByRole('button', { name: /Laden/ }).click(); await warte(7000); await app.foto('1-laedt'); }
    await m.locator('.laptop-da').waitFor({ timeout: 20 * 60000 }); sag(`Gemma geladen nach ${sek(ab)}`); await app.foto('2-geladen');
    const waehle = (n) => s.getByRole('radio', { name: n }).click();
    await s.click('.neu-knopf'); await waehle('Laptop'); await waehle('Fragen'); await app.gib('Was kostet das kabellose Ladepad, und wie schnell ist es beim Kunden?'); await warte(9000); await app.foto('3-denkt');
    const eins = await antwort('Frage', 10 * 60000); await app.foto('4-frage'); const pad = JSON.parse(fs.readFileSync(path.join(PROJEKT, 'products.json'), 'utf8')).find((p) => p.id === 65);
    stimmt('Antwort stimmt', eins.includes(pad.price.toFixed(2).replace('.', ',')) && new RegExp(pad.shippingTime.match(/\d+/g).join('\\D{1,8}')).test(eins), `${pad.price} €, ${pad.shippingTime}`);
    if (win) { const da = ps("(Get-Process 'llama-server').Modules.FileName").split(/\r?\n/).filter((d) => /(llama|ggml|msvcp140|vcruntime140)/i.test(path.basename(d))), fremd = da.filter((d) => !d.toLowerCase().startsWith(ORT.toLowerCase())); stimmt('Alle Bausteine kommen aus dem Setup', da.some((d) => /msvcp140/i.test(d)) && !fremd.length, da.map((d) => path.basename(d)).join(', ') + (fremd.length ? ` FREMD: ${fremd.join(', ')}` : '')); }
    // Beim Lesen soll man sehen, dass es vorangeht. Auf Nevios Laptop stand die Anzeige eine Minute auf 0 % und beim Schreiben auf 100 %.
    await s.evaluate(() => { window.verlauf = []; setInterval(() => { const j = document.querySelector('.jetzt > span:nth-child(2)'), t = j && j.innerText; if (t && t !== window.verlauf.at(-1)) window.verlauf.push(t); }, 150); });
    await s.click('.neu-knopf'); await waehle('Machen'); await app.gib('Ändere auf der Versandseite (infos/versand.html) die große Überschrift zu „Versand und Lieferzeit“.');
    await antwort('Änderung', 15 * 60000); await app.foto('5-geaendert'); stimmt('Änderung stimmt', /<h1[^>]*>\s*Versand und Lieferzeit\s*<\/h1>/.test(fs.readFileSync(path.join(PROJEKT, 'infos', 'versand.html'), 'utf8')), git('diff', '--stat').replace(/\s+/g, ' '));
    const v = await s.evaluate(() => window.verlauf); stimmt('Anzeige beim Lesen geht voran', v.filter((t) => /liest .*, [1-9]\d? %/.test(t)).length > 3 && v.some((t) => /schreibt/.test(t)), v.join(' | ').replaceAll('Gemma 4 E4B ', '').slice(0, 700));
    // Nach einer Pause geht es da weiter, wo es war: Gelesenes kommt von der Platte, und „daraus“ meint die Zeile von eben.
    stimmt('Die Anweisung liest es einmal', v.some((t) => /liest einmal die Anweisung/.test(t))); await app.rufe('lokalEnde'); const dort = path.join(DATEN, 'modelle', 'gelesen'), g = fs.readdirSync(dort).filter((d) => d.startsWith('g-')).map((d) => path.join(dort, d)).sort((x, y) => fs.statSync(y).mtimeMs - fs.statSync(x).mtimeMs)[0];
    await s.evaluate(() => { window.verlauf = []; }); const seit = Date.now(); await app.gib('Mach daraus „Versand, Lieferzeit und Kosten“.'); await s.waitForFunction(() => document.querySelectorAll('.antwort').length === 2); await antwort('Nachtrag nach der Pause', 10 * 60000); await app.foto('6-nachtrag');
    const danach = await s.evaluate(() => window.verlauf); stimmt('Der Nachtrag ändert dieselbe Zeile', /<h1[^>]*>\s*Versand, Lieferzeit und Kosten\s*<\/h1>/.test(fs.readFileSync(path.join(PROJEKT, 'infos', 'versand.html'), 'utf8')), git('diff', '--stat').replace(/\s+/g, ' '));
    stimmt('Gelesenes kam von der Platte', Boolean(g) && fs.statSync(g).mtimeMs >= seit && !danach.some((t) => /Anweisung/.test(t)), `${g ? `${(fs.statSync(g).size / 1e6).toFixed(0)} MB, ` : ''}${danach.join(' | ').replaceAll('Gemma 4 E4B ', '').slice(0, 500)}`);
    await s.click('.neu-knopf'); await app.gib('welches llm?'); const wer = await antwort('Wer bist du', 5 * 60000); await app.foto('7-wer'); stimmt('Nennt sein Modell und macht keinen Bericht über Dateien', /Gemma/.test(wer.split('Gemma 4 E4B auf dem Laptop')[0]) && !/Datei/i.test(wer.split('Gemma 4 E4B auf dem Laptop')[0]), wer.slice(0, 200));
    stimmt('Keine Fehler in der Oberfläche', !app.fehler.length, app.fehler.slice(0, 4).join(' | '));
    // Zu und gleich wieder auf, während sie noch ablegt, was das Modell gelesen hat: Sie geht danach von selbst auf.
    const ab2 = Date.now(), zu = app.schliesse(); await warte(100); const neu = await oeffne({}, zu); stimmt('Zugemacht und gleich wieder geöffnet', (await neu.rufe('stand')).projekt.ordner === PROJEKT, sek(ab2));
    neu.s.evaluate(() => window.close()).catch(() => {}); await bis('Ende der App', () => fetch('http://127.0.0.1:9333/json/version').then(() => false, () => true), 20000); await warte(1500);
    if (win) stimmt('Das Modell läuft nicht weiter', !laeuft() && !laeuft('llama-server'));
  } catch (e) { await app.foto('abbruch').catch(() => {}); throw e; } finally { app.brich(); }
}

// ── Teil 3: VS Code ──────────────────────────────────────────────────────
async function teilVscode() {
  await richteEin(); const m = await pappe(), code = path.join(process.env.LOCALAPPDATA, 'Programs', 'Microsoft VS Code'), da = path.join(os.tmpdir(), 'vscode-setup.exe');
  if (!fs.existsSync(path.join(code, 'Code.exe'))) {
    const a = await fetch('https://update.code.visualstudio.com/latest/win32-x64-user/stable'); fs.writeFileSync(da, Buffer.from(await a.arrayBuffer()));
    await zuende(spawn(da, ['/VERYSILENT', '/NORESTART', '/MERGETASKS=!runcode'], { stdio: 'ignore' }), 300000);
  }
  sag(`VS Code ${execFileSync('cmd', ['/d', '/s', '/c', `""${path.join(code, 'bin', 'code.cmd')}" --version"`], { encoding: 'utf8', windowsVerbatimArguments: true }).split(/\r?\n/)[0]}`);
  const app = await oeffne(); let ab = Date.now();
  try {
    await app.trage(m.basis); await app.s.waitForSelector('.angebot'); await app.foto('1-angebot'); await app.s.click('.angebot .knopf-rand'); await app.s.waitForSelector('.angebot', { state: 'detached', timeout: 120000 });
    stimmt('Erweiterung über die App eingebaut', (await app.rufe('vscodeStand')).eingebaut === FASSUNG, sek(ab)); await app.schliesse();
  } catch (e) { await app.foto('abbruch').catch(() => {}); throw e; } finally { app.brich(); }
  // Steht dort noch eine ältere Fassung, zieht die App sie von selbst nach.
  const liste = path.join(os.homedir(), '.vscode', 'extensions', 'extensions.json'); fs.writeFileSync(liste, fs.readFileSync(liste, 'utf8').replace(`"version":"${FASSUNG}"`, '"version":"0.9.0"')); const app2 = await oeffne(); ab = Date.now();
  try { const vorher = (await app2.rufe('vscodeStand')).eingebaut; await bis('Neue Fassung der Erweiterung', async () => (await app2.rufe('vscodeStand')).eingebaut === FASSUNG, 90000); stimmt('Ältere Erweiterung von selbst erneuert', vorher === '0.9.0', sek(ab)); await app2.schliesse(); } finally { app2.brich(); }

  const k = spawn(path.join(code, 'Code.exe'), ['--remote-debugging-port=9444', PROJEKT], { stdio: 'ignore' }), b = await draht(9444);
  const s = await bis('Fenster von VS Code', () => b.contexts().flatMap((c) => c.pages()).find((x) => /workbench/.test(x.url())), 60000); s.setDefaultTimeout(30000);
  const rahmen = (ansicht = '') => bis(`Webansicht ${ansicht}`, async () => { for (const f of s.frames()) { if (await f.evaluate((a) => Boolean(document.getElementById('werkstatt')) && (document.body.dataset.ansicht || '') === a, ansicht).catch(() => false)) return f; } return null; }, 30000);
  const befehl = async (t) => { await s.keyboard.press('F1'); await s.waitForSelector('.quick-input-widget input'); await s.keyboard.type(t, { delay: 8 }); await warte(900); await s.keyboard.press('Enter'); await warte(600); };
  try {
    await s.waitForSelector('.monaco-workbench .activitybar');
    // Ein frisches VS Code begrüßt einen erst und fragt dann, ob man dem Ordner vertraut.
    await s.click('.onboarding-a-close-btn', { timeout: 20000 }).then(() => s.waitForSelector('.onboarding-a-overlay', { state: 'detached' })).catch(() => sag('Keine Begrüßung'));
    await s.click('.monaco-dialog-box .monaco-button:has-text("trust")', { timeout: 6000 }).catch(() => sag('Keine Frage nach dem Vertrauen')); await warte(4000); bildschirm('2-vscode');
    ab = Date.now(); await s.click('.activitybar [aria-label*="Maios Werkstatt"]');
    // Ohne diese Frage gilt der Ordner als fremd. Dann sagt die Werkstatt, was zu tun ist.
    const frei = s.locator('.sidebar >> text=Ordner freigeben'), gibFrei = async (n) => { bildschirm(n); await frei.click(); await s.click('.workspace-trust-editor .monaco-button:has-text("Trust") >> nth=0'); await warte(1500); await s.keyboard.press('Escape'); return await frei.count() === 0; };
    if (await frei.waitFor({ timeout: 8000 }).then(() => true).catch(() => false)) { stimmt('Ordner über den Hinweis freigegeben', await gibFrei('2-fremder-ordner')); ab = Date.now(); }
    const f = await rahmen(); await f.waitForSelector('.karten', { timeout: 60000 }); stimmt('Modelle kommen aus der App im Hintergrund', laeuft() > 0 && !fenster().length, sek(ab)); await warte(1200); bildschirm('3-leiste');
    ab = Date.now(); await f.fill('.zettel textarea', AUFTRAG); await f.press('.zettel textarea', 'Enter'); await erlaube(f, 'node -v'); await f.waitForSelector('.rueckfrage:has-text("agb.html")'); await warte(500); bildschirm('4-rueckfrage'); await erlaube(f, 'agb.html'); await f.waitForSelector('.schluss-zeile', { timeout: 60000 }); await warte(600);
    stimmt('Auftrag in VS Code', git('diff', '--stat').includes('marke.css') && m.bilder.length === 2, `${sek(ab)}, ${m.bilder.map(breite).join(', ')}`); const selbst = await geprueft(f); stimmt('Auch dort selbst nachgesehen', /Startseite am Handy in Ordnung/.test(selbst) && /Prüfungen des Shops \d+ in Ordnung/.test(selbst) && !/WARNUNG/.test(selbst), selbst);
    await f.click('.datei-zeile:has-text("marke.css")'); await warte(2500); bildschirm('5-unterschied');
    await f.click('.kopf-vscode [aria-label="Vorschau"]'); const v = await rahmen('vorschau'); await v.waitForSelector('iframe', { timeout: 60000 }); const shop = await bis('Shop', () => s.frames().find((x) => /^http:\/\/127\.0\.0\.1:417/.test(x.url())), 30000); await shop.waitForSelector('.m-karte'); await warte(2500); bildschirm('6-vorschau');
    await chat(s, f).catch((e) => { stimmt('Chat von VS Code', false, e.message.split('\n')[0]); bildschirm('7-chat-abbruch'); });
    // Etwas ganz Neues: Mit dem anderen Ordner lädt VS Code das Fenster neu. Die Werkstatt soll danach von selbst wieder aufgehen, ohne Klick auf ihr Symbol.
    ab = Date.now(); await befehl('Maios: Neues Projekt'); await s.keyboard.type('Probe'); await s.keyboard.press('Enter'); await bis('Fenster mit dem neuen Projekt', async () => /\bProbe\b/.test(await s.title().catch(() => '')), 60000);
    await s.click('.monaco-dialog-box .monaco-button:has-text("trust")', { timeout: 5000 }).catch(() => {}); if (await frei.waitFor({ timeout: 15000 }).then(() => true).catch(() => false)) await gibFrei('9-neues-projekt');
    const n = await rahmen(); await n.waitForSelector('.karten', { timeout: 60000 }); await warte(1000); bildschirm('10-neues-projekt'); stimmt('Neues Projekt: Die Werkstatt geht dort von selbst auf', fs.existsSync(path.join(os.homedir(), 'Projekte', 'Probe')) && /Etwas bauen/.test(await n.innerText('.karten >> nth=0')), sek(ab));
  } catch (e) { bildschirm('abbruch'); throw e; } finally { await befehl('workbench.action.quit').catch(() => {}); await zuende(k, 15000).catch(() => {}); await m.zu(); }
  // Die App läuft jetzt noch ohne Fenster weiter. Ein Update muss trotzdem gehen.
  sag(`App im Hintergrund: ${laeuft()} Prozesse`); await richteEin(); stimmt('Update schließt auch die App im Hintergrund', !laeuft());
}

// Der Chat, den VS Code selbst mitbringt: ein Knopf in der Seitenleiste, dann fragen. Ohne Konto bei GitHub.
async function chat(s, f) {
  const steht = async () => (await s.innerText('.auxiliarybar')).replace(/\n+/g, ' | '), ab = Date.now();
  await f.click('[aria-label="Modelle"]'); await f.click('text=Chat mit diesen Modellen öffnen'); await bis('Chat mit „Local“', async () => await s.locator('.auxiliarybar .interactive-input-editor').count() && / Local /.test(await steht()), 60000);
  await warte(2500); bildschirm('7-chat'); sag(`Chat nach ${sek(ab)}: ${(await steht()).slice(0, 400)}`);
  await s.click('.auxiliarybar .interactive-input-editor'); await s.keyboard.type('Sag hallo'); await s.keyboard.press('Enter');
  await bis('Antwort im Chat', async () => { if (await s.locator('.monaco-dialog-box').count()) throw new Error(`Fenster: ${(await s.innerText('.monaco-dialog-box')).replace(/\n+/g, ' ').slice(0, 200)}`); return (await steht()).includes('die Werkstatt ist da'); }, 60000);
  await warte(800); bildschirm('8-chat-antwort'); stimmt('Chat von VS Code antwortet mit Maios Auto, ohne Anmeldung', true, sek(ab));
}

// ── Teil 4: Windows schützt „Dokumente“ ──────────────────────────────────
// Läuft, solange noch jeder schreiben darf: Auf GitHub liegt Neueres, und im Ordner liegt etwas, das nicht mitkommen soll.
function vorSchutz() { neueresAufGithub(); fs.writeFileSync(path.join(PROJEKT, '.env'), 'GEHEIM=1\n'); fs.writeFileSync(path.join(PROJEKT, 'nur hier.txt'), 'x'); }

async function teilSchutz() {
  const neuester = git('--git-dir', path.join(os.tmpdir(), 'maios-oben.git'), 'rev-parse', 'rebrand'), neu = path.join(os.homedir(), 'Projekte', 'Maios'), hier = (n) => path.join(neu, n), dort = (...a) => execFileSync('git', a, { cwd: neu, encoding: 'utf8' }).trim(), vorher = fs.readFileSync(path.join(PROJEKT, 'marke.css'));
  // Ohne diese Probe wäre der Rest auch dann grün, wenn der Schutz gar nicht an ist. Nach dem Einschalten greift er mal sofort, mal erst später.
  const probe = path.join(PROJEKT, 'probe.txt'), ab0 = Date.now(), zu = await bis('Schutz', () => { try { fs.writeFileSync(probe, 'x'); fs.rmSync(probe); return false; } catch { return true; } }, 180000).then(() => true, () => false); stimmt('Windows schützt den Ordner', zu, `${PROJEKT}, nach ${sek(ab0)}`);
  await richteEin(); const m = await pappe(); let app = await oeffne(); const { s } = app;
  try {
    await app.trage(m.basis); await s.waitForSelector('.umzug'); await app.foto('1-geschuetzt'); bildschirm('1-bildschirm'); sag((await s.innerText('.umzug')).replace(/\n+/g, ' | '));
    await s.fill('.zettel textarea', AUFTRAG); await s.press('.zettel textarea', 'Enter'); const nein = (await s.innerText('.meldung:has-text("nichts ändern")', { timeout: 10000 })).trim(); stimmt('Kein halber Auftrag', !(await app.rufe('auftraege')).length, nein);

    const ab = Date.now(); await s.click('.umzug .knopf-tinte');
    await bis('Umzug', async () => { if (await s.locator('.neuer-stand.klemmt').count()) throw new Error((await s.innerText('.neuer-stand')).trim()); return !await s.locator('.neuer-stand').count(); }, 600000); await app.foto('2-umgezogen');
    // vorrat.md hat im Shop gemischte Zeilenenden und gilt darum in jedem frischen Ordner als geändert.
    const offen = dort('status', '--porcelain').split('\n').filter((x) => x && !x.endsWith('vorrat.md'));
    stimmt('Umgezogen, gleich auf dem neuesten Stand', (await app.rufe('stand')).projekt.ordner === neu && dort('rev-parse', 'HEAD') === neuester && !offen.length && fs.existsSync(hier('node_modules/express')), `${sek(ab)}, ${(await s.innerText('.meldung >> nth=-1')).trim()} ${offen.slice(0, 5).join(', ')}`);
    stimmt('Zugangsdaten und Fremdes sind dort geblieben', ['.env', 'nur hier.txt'].every((n) => fs.existsSync(path.join(PROJEKT, n)) && !fs.existsSync(hier(n))));

    await app.gib(AUFTRAG); await erlaube(s, 'node -v'); await erlaube(s, 'agb.html'); await app.fertig(); await app.foto('3-auftrag'); const selbst = await geprueft(s); stimmt('Auch hier selbst nachgesehen', /Prüfungen des Shops \d+ in Ordnung/.test(selbst) && !/WARNUNG/.test(selbst), selbst);
    stimmt('Auftrag ändert nur den neuen Ordner', fs.readFileSync(hier('marke.css'), 'utf8').includes('.m-preis { font-size: 1.2em; font-weight') && fs.readFileSync(path.join(PROJEKT, 'marke.css')).equals(vorher));
    await s.click('button:has-text("In Git speichern")'); await s.waitForSelector('.git-liste'); await s.fill('.git-speichern input[type=text]', 'Probe'); await s.click('.git-speichern > .knopf-tinte'); await s.waitForSelector('.meldung:has-text("Gespeichert")'); stimmt('In Git gespeichert, mit dem Namen von vorher', dort('log', '-1', '--format=%s, %an') === 'Probe, Probe', dort('log', '-1', '--format=%h %s, %an'));
    await s.click('.schluss button:has-text("Ansehen")'); const shop = await bis('Shop in der Vorschau', () => s.frames().find((f) => /^http:\/\/127\.0\.0\.1:/.test(f.url())), 60000); await shop.waitForSelector('h1#agb', { timeout: 30000 }); await warte(1500); await app.foto('4-vorschau'); stimmt('Vorschau zeigt die Änderung im neuen Ordner', (await app.rufe('stand')).vorschau.art === 'server', shop.url());
    stimmt('Keine Fehler in der Oberfläche', !app.fehler.length, app.fehler.slice(0, 4).join(' | ')); await app.schliesse();
    app = await oeffne(); stimmt('Beim nächsten Start gleich der neue Ordner', (await app.rufe('stand')).projekt.ordner === neu); await app.schliesse();
  } catch (e) { await app.foto('abbruch').catch(() => {}); bildschirm('abbruch-bildschirm'); throw e; } finally { app.brich(); await m.zu(); }
}

const [was, ...arg] = process.argv.slice(2);
if (was === 'bilder') hole(arg[0]);
else {
  const tu = { programm: teilProgramm, laptop: teilLaptop, vscode: teilVscode, vorschutz: vorSchutz, schutz: teilSchutz }[was]; if (!tu) throw new Error('programm, laptop, vscode, vorschutz, schutz oder bilder?');
  try { await tu(); } catch (e) { console.log(`❌ ${e.stack}`); process.exitCode = 1; }
  process.exit(process.exitCode || 0);
}
