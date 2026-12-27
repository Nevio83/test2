// Der Meister macht aus einem Auftrag ein fertiges Video: Plan, Stimme, Bilder, Ton, Prüfung.
// Er läuft als eigener Prozess ohne Fenster und meldet jeden Schritt als Zeile „@@{…}“.
// Aufruf: meister.js <auftrag.json>; endet die Verbindung zur App, hört auch er auf.

const { spawn } = require('node:child_process');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { STUDIO, IST_PAKET, STIMME, folgeEltern } = require('./pfade.js');
const { Stimme, wav, RATE } = require('./stimme.js');
const ff = require('./ffmpeg.js');
const film = require('./film.js');
const ton = require('./ton.js');
const { OHNE_SKALIERUNG } = require('./fenster.js');

const melde = (d) => process.stdout.write(`@@${JSON.stringify(d)}\n`);
const kinder = new Set();
const halt = () => { for (const k of kinder) k.kill('SIGKILL'); ff.halteAn(); };

/** Eine Werkbank rechnet einen Teil der Bilder. */
function werkbank(auftrag, ordner, nr, { grafik, beiStand, art = 'werkbank', geduld = 60000 }) {
  const datei = auftrag.datei || path.join(ordner, `werkbank-${nr}.json`);
  if (!auftrag.datei) fs.writeFileSync(datei, JSON.stringify(auftrag));
  const args = [...(IST_PAKET ? [] : [STUDIO]), `--${art}=${datei}`, OHNE_SKALIERUNG, ...(grafik ? [] : ['--ohne-grafikkarte']), ...(process.env.MAIOS_SCHALTER || '').split(' ').filter(Boolean)];
  const { ELECTRON_RUN_AS_NODE: _n, ...umgebung } = process.env;
  const k = spawn(process.env.MAIOS_ELECTRON || process.execPath, args, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, env: umgebung });
  kinder.add(k);
  try { os.setPriority(k.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* nicht überall erlaubt */ }
  return new Promise((ja, nein) => {
    let rest = '', info = null, fehler = null, fertig = false, uhr = null, laerm = '';
    const wecke = (ms) => { clearTimeout(uhr); uhr = setTimeout(() => { fehler = Object.assign(new Error('Die Grafik antwortet nicht mehr.'), { grafik: true }); k.kill('SIGKILL'); }, ms); };
    wecke(Math.max(120000, geduld));
    k.stderr.on('data', (d) => { laerm = (laerm + d).slice(-4000); });
    k.stdout.on('data', (d) => {
      rest += d;
      const zeilen = rest.split('\n');
      rest = zeilen.pop();
      for (const zeile of zeilen) {
        if (!zeile.startsWith('@@')) continue;
        const m = JSON.parse(zeile.slice(2));
        wecke(geduld);
        if (m.bereit) info = m;
        else if (m.fehler) fehler = Object.assign(new Error(m.fehler), { grafik: m.art === 'absturz' || /Grafiksystem|WebGL|context/i.test(m.fehler), stapel: m.stapel });
        else if (m.fertig) fertig = true;
        else if (m.seite) melde({ hinweis: m.seite });
        if (beiStand) beiStand(m);
      }
    });
    k.on('error', (f) => { clearTimeout(uhr); kinder.delete(k); nein(f); });
    k.on('close', (code) => {
      clearTimeout(uhr);
      kinder.delete(k);
      if (fertig) ja(info);
      else nein(fehler || Object.assign(new Error(`Die Werkbank endete mit ${code}. ${laerm.trim().split('\n').slice(-2).join(' ')}`), { grafik: true }));
    });
  });
}

/** Foto der Produktseite: frisch aus dem Shop; ohne Internet das mitgelieferte. */
async function seitenfoto(p, ordner, { grafik }) {
  const vorrat = path.join(STUDIO, 'app', 'stile', 'seiten', `${p.id}.json`), ziel = path.join(ordner, 'seite'), datei = path.join(ordner, 'seitenfoto.json');
  if (process.env.MAIOS_OHNE_NETZ !== '1') {
    await fsp.writeFile(datei, JSON.stringify({ adresse: `https://maiosshop.com/produkte/${p.slug}.html`, ziel, ordner, frist: fs.existsSync(vorrat) ? 70000 : 100000 }));
    try {
      await werkbank({ datei }, ordner, 'seite', { grafik, art: 'seitenfoto', geduld: 130000 });
      const s = JSON.parse(await fsp.readFile(`${ziel}.json`, 'utf8')), soll = p.price.toFixed(2);
      if (s.preisText && s.preisText.replace(',', '.').includes(soll)) return '/auftrag/seite';
      melde({ hinweis: `Die Seite zeigt ${s.preisText}, die Produktliste ${soll}.` });
    } catch (f) { melde({ hinweis: `Seitenfoto: ${f.message}` }); }
  }
  if (fs.existsSync(vorrat)) return `/studio/seiten/${p.id}`;
  throw new Error(`Von „${p.name}“ gibt es noch kein Foto der Produktseite. Mit Internet klappt es.`);
}

/** Wie viele Teile gleichzeitig: Jede Werkbank braucht rund zwei Kerne. */
const gleichzeitig = () => Math.max(1, Math.min(4, Math.round(os.cpus().length / 2.6)));

async function rechne(a, plan, ordner) {
  let grafik = a.grafik !== false;
  for (;;) {
    const teile = a.teile || gleichzeitig(), stand = Array(teile).fill([0, 1]);
    const eins = (teil) => werkbank({
      ordner, liste: a.liste, vorlage: plan.vorlage, cfg: 'plan.json', teil, teile, mb: film.MB_MAX, ziel: path.join(ordner, `bild-${teil}.mp4`), vorschau: teil === 0, fps: 30, crf: plan.crf || 17, preset: a.preset
    }, ordner, teil, {
      grafik,
      beiStand: (m) => {
        if (!m.bild) return;
        stand[teil] = [m.bild, m.von];
        const fertig = stand.reduce((s, x) => s + x[0], 0), alle = stand.reduce((s, x) => s + x[1], 0);
        melde({ schritt: 'bilder', anteil: fertig / Math.max(alle, 1), ...(m.vorschau ? { vorschau: m.vorschau } : {}) });
      }
    });
    const lauf = await Promise.allSettled(Array.from({ length: teile }, async (_, i) => {
      try { return await eins(i); } catch (f) { for (const k of kinder) k.kill('SIGKILL'); throw f; }
    }));
    const schlecht = lauf.filter((l) => l.status === 'rejected').map((l) => l.reason);
    if (!schlecht.length) return { info: lauf[0].value, teile: lauf.map((_, i) => path.join(ordner, `bild-${i}.mp4`)), grafik };
    // Der erste echte Fehler zählt; macht die Grafikkarte Ärger, rechnet beim zweiten Anlauf der Prozessor
    const f = schlecht.find((x) => !x.grafik) || schlecht[0];
    if (!f.grafik || !grafik) throw f;
    melde({ hinweis: `Grafikkarte: ${f.message}`, schritt: 'bilder', anteil: 0 });
    grafik = false;
  }
}

async function los(datei) {
  const a = JSON.parse(await fsp.readFile(datei, 'utf8')), ordner = path.dirname(datei), t0 = Date.now(), zeiten = {};
  const takt = (n) => { zeiten[n] = Date.now() - t0; };
  const liste = JSON.parse(await fsp.readFile(a.liste, 'utf8'));
  melde({ schritt: 'plan' });

  // Stimme: Der Plan sagt, was gesprochen wird, und richtet seine Szenen nach der Länge
  const stimme = a.stimme && a.stimme !== 'ohne' ? new Stimme(STIMME) : null, saetze = [];
  const sage = async (text, wahl = {}) => {
    if (!stimme || !text) return null;
    melde({ schritt: 'stimme', satz: text });
    const t = await stimme.sprich(text, a.stimme, wahl), s = { text, ton: t, rate: RATE, dauer: t.length / RATE };
    await fsp.writeFile(path.join(ordner, `satz-${saetze.length}.wav`), wav([t]));
    saetze.push(s);
    return s;
  };
  const { plane } = require('../stile/plan.js');
  const plan = await plane({ stil: a.stil, produkte: a.produkte || [], saat: a.saat || 1, folge: a.folge, wunsch: a.wunsch, stimme: !!stimme, sage, liste, seite: (p) => seitenfoto(p, ordner, { grafik: a.grafik !== false }) });
  await fsp.writeFile(path.join(ordner, 'plan.json'), JSON.stringify(plan.cfg));
  takt('plan');

  if (a.nurBilder) {                                              // Standbilder zum Ansehen
    const info = await werkbank({ ordner, liste: a.liste, vorlage: plan.vorlage, cfg: 'plan.json', bilder: a.nurBilder.map((t, i) => ({ t, datei: path.join(ordner, `still-${String(i).padStart(2, '0')}.jpg`), breite: a.breite || 540 })) }, ordner, 'still', { grafik: a.grafik !== false });
    melde({ fertig: { dauer: info.dauer, ereignisse: info.ereignisse.length, sprache: (plan.sprache || []).map((s) => [s.ab, s.satz && s.satz.dauer]) } });
    return;
  }

  melde({ schritt: 'bilder', anteil: 0 });
  const { info, teile, grafik } = await rechne(a, plan, ordner);
  takt('bilder');
  melde({ schritt: 'ton' });
  const p = (n) => path.join(ordner, n), sprache = (plan.sprache || []).filter((s) => s.satz).map((s) => ({ ab: s.ab, ton: s.satz.ton, rate: s.satz.rate }));
  await film.fuege(teile, p('bild.mp4'));
  const musik = plan.musik ? { datei: ton.musikDatei(plan.musik.stueck), db: plan.musik.db ?? (sprache.length ? -7 : -4), ab: plan.musik.ab || 0 } : null;
  const m = await ton.mische({ dauer: info.dauer, ereignisse: plan.stumm ? [] : [...info.ereignisse, ...(plan.ereignisse || [])], klangDb: plan.klangDb ?? 0, sprache, musik });
  await ton.schreibeWav(p('roh.wav'), m.mit);
  const gewinn = await film.pegle(p('roh.wav'), p('ton.wav'));
  await film.vertone(p('bild.mp4'), p('ton.wav'), p('film.mp4'), plan.titel, info.dauer);
  if (musik) {
    await ton.schreibeWav(p('roh2.wav'), m.ohne);
    await film.pegle(p('roh2.wav'), p('ton2.wav'), sprache.length ? null : Math.min(gewinn, 12));
    await film.vertone(p('bild.mp4'), p('ton2.wav'), p('ohne-musik.mp4'), plan.titel, info.dauer);
  }
  await ff.einzelbild(p('film.mp4'), Math.min(plan.titelbild ?? 1, info.dauer - .1), p('plakat.jpg'));
  takt('ton');
  melde({ schritt: 'pruefung' });
  const pruefung = await film.pruefe(p('film.mp4'), { still: plan.stumm && !musik && !sprache.length });
  takt('pruefung');
  melde({
    fertig: {
      film: p('film.mp4'), ohneMusik: musik ? p('ohne-musik.mp4') : null, plakat: p('plakat.jpg'), dauer: info.dauer, titel: plan.titel, produkte: plan.produkte, beitrag: plan.beitrag || null,
      stimme: stimme ? a.stimme : null, pruefung, grafik, zeiten
    }
  });
}

if (require.main === module) {
  process.stdin.on('end', () => { halt(); process.exit(9); });
  folgeEltern(() => { halt(); process.exit(9); });
  process.stdin.on('error', () => {});
  process.stdin.resume();
  process.on('exit', halt);
  los(process.argv[2]).then(() => process.exit(0), (f) => { halt(); melde({ fehler: f.message, stapel: String(f.stapel || f.stack).slice(0, 1500) }); process.exit(1); });
}

module.exports = { los, werkbank };
